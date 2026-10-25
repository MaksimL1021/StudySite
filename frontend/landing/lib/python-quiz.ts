/**
 * Тестовые задачи к параграфам курса «Python с нуля»: блок «Задачи» в конце
 * параграфа на /learn/[courseId]/python (PyQuiz.tsx) и счётчик «задачи n/k» под
 * подглавой в «Содержании».
 *
 * Файл СГЕНЕРИРОВАН скриптом scripts/build-python-quiz.mjs из банка
 * scripts/python-quiz.md — руками не редактировать, править md и пересобирать.
 * Пока это заглушка до базы: задачи живут в коде, решённые не сохраняются.
 *
 * Ключ — id подблока из `python-course.ts`. Тип задачи: `single` (один правильный
 * вариант), `multi` (правильных может быть несколько), `input` (ответ вписывается,
 * сравнивается с `answer`), `code` (ученик пишет программу, она прогоняется на
 * `tests` в браузере). `prompt` и тексты вариантов — markdown. У «код» бывают
 * `starter` (заготовка в редакторе) и `inputFile` (ввод теста кладётся в этот файл).
 */

export type PyQuizOption = { text: string; correct: boolean };

/** Тест задачи «код»: ввод на stdin и ожидаемый вывод; `example` показывается в условии. */
export type PyQuizTest = { input: string; output: string; example: boolean };

export type PyQuizTask = {
  /** Стабильный id вида «2.1-3» (подблок-номер задачи). */
  id: string;
  kind: 'single' | 'multi' | 'input' | 'code';
  prompt: string;
  options?: PyQuizOption[];
  answer?: string;
  tests?: PyQuizTest[];
  starter?: string;
  inputFile?: string;
};

export const PYTHON_QUIZ: Record<string, PyQuizTask[]> = {
  '2.1': [
    {
      id: '2.1-1',
      kind: 'single',
      prompt: 'Что такое переменная в Python?',
      options: [
        {
          text: 'Именованная ссылка на объект, который хранится в памяти',
          correct: true,
        },
        {
          text: 'Сам объект, записанный в память компьютера',
          correct: false,
        },
        {
          text: 'Команда, которая выводит значение на экран',
          correct: false,
        },
        {
          text: 'Математическое равенство двух значений',
          correct: false,
        },
      ],
    },
    {
      id: '2.1-2',
      kind: 'single',
      prompt: 'Что означает знак `=` в строке `x = 5`?',
      options: [
        {
          text: 'Проверку, равно ли `x` пяти',
          correct: false,
        },
        {
          text: 'Присваивание: имя `x` начинает ссылаться на число 5',
          correct: true,
        },
        {
          text: 'Математическое равенство, как в уравнении',
          correct: false,
        },
        {
          text: 'Вывод числа 5 на экран',
          correct: false,
        },
      ],
    },
    {
      id: '2.1-3',
      kind: 'multi',
      prompt: 'Какие имена можно использовать для переменных в Python?',
      options: [
        {
          text: '`age`',
          correct: true,
        },
        {
          text: '`full_name`',
          correct: true,
        },
        {
          text: '`num2`',
          correct: true,
        },
        {
          text: '`_count`',
          correct: true,
        },
        {
          text: '`2num`',
          correct: false,
        },
        {
          text: '`my name`',
          correct: false,
        },
        {
          text: '`for`',
          correct: false,
        },
        {
          text: '`full-name`',
          correct: false,
        },
      ],
    },
    {
      id: '2.1-4',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nx = 3\n# x = 10\nprint(x)\n```',
      options: [
        {
          text: '3',
          correct: true,
        },
        {
          text: '10',
          correct: false,
        },
        {
          text: '13',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '2.1-5',
      kind: 'input',
      prompt:
        "Что покажет приведённый ниже код?\n\n```python\nlanguage = 'Python'\nlanguage = 'Pascal'\nprint(language)\n```",
      answer: 'Pascal',
    },
    {
      id: '2.1-6',
      kind: 'input',
      prompt:
        "Что покажет приведённый ниже код?\n\n```python\na = 'C++'\nb = 'Python'\nc = 'Java'\nc = b\na = c\nprint(a)\n```",
      answer: 'Python',
    },
    {
      id: '2.1-7',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nScore = 10\nscore = 20\nprint(Score)\n```',
      options: [
        {
          text: '10',
          correct: true,
        },
        {
          text: '20',
          correct: false,
        },
        {
          text: '30',
          correct: false,
        },
        {
          text: 'Ошибку: переменная `Score` уже существует',
          correct: false,
        },
      ],
    },
    {
      id: '2.1-8',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nx, y, z = 5, 7, 3\nprint(y)\n```',
      options: [
        {
          text: '5',
          correct: false,
        },
        {
          text: '7',
          correct: true,
        },
        {
          text: '3',
          correct: false,
        },
        {
          text: '5 7 3',
          correct: false,
        },
      ],
    },
    {
      id: '2.1-9',
      kind: 'multi',
      prompt: 'Какие строки кода создают три переменные `a`, `b` и `c`, каждая из которых равна 0?',
      options: [
        {
          text: '`a = b = c = 0`',
          correct: true,
        },
        {
          text: '`a, b, c = 0, 0, 0`',
          correct: true,
        },
        {
          text: '`a b c = 0`',
          correct: false,
        },
        {
          text: '`a, b, c = 0`',
          correct: false,
        },
        {
          text: '`a = 0, b = 0, c = 0`',
          correct: false,
        },
      ],
    },
    {
      id: '2.1-10',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = 6\nb = 2\nc = a + b\nc = c * 2\na = b\nb = c - a\nprint(a + b)\n```',
      answer: '16',
    },
    {
      id: '2.1-11',
      kind: 'single',
      prompt: 'Почему строка `in = 20` приводит к ошибке?',
      options: [
        {
          text: 'Имя переменной слишком короткое',
          correct: false,
        },
        {
          text: 'Имя переменной начинается с цифры',
          correct: false,
        },
        {
          text: '`in` это служебное слово Python, его нельзя использовать как имя',
          correct: true,
        },
        {
          text: 'Число 20 нельзя присвоить переменной',
          correct: false,
        },
      ],
    },
    {
      id: '2.1-12',
      kind: 'multi',
      prompt: 'Выберите верные утверждения.',
      options: [
        {
          text: 'Python различает заглавные и строчные буквы в именах переменных',
          correct: true,
        },
        {
          text: '`var` и `Var` это одна и та же переменная',
          correct: false,
        },
        {
          text: 'Имя переменной может начинаться со знака подчёркивания',
          correct: true,
        },
        {
          text: 'Интерпретатор выполняет текст, написанный после знака `#`',
          correct: false,
        },
        {
          text: 'При множественном присваивании имён слева и значений справа должно быть поровну',
          correct: true,
        },
      ],
    },
  ],
  '2.2': [
    {
      id: '2.2-1',
      kind: 'single',
      prompt: 'Как называются значения, которые передаются функции `print()` в скобках?',
      options: [
        {
          text: 'Параметры вывода',
          correct: false,
        },
        {
          text: 'Аргументы',
          correct: true,
        },
        {
          text: 'Переменные цикла',
          correct: false,
        },
        {
          text: 'Приглашения',
          correct: false,
        },
      ],
    },
    {
      id: '2.2-2',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint("One Shot")\n```',
      options: [
        {
          text: 'One Shot',
          correct: true,
        },
        {
          text: '"One Shot"',
          correct: false,
        },
        {
          text: "'One Shot'",
          correct: false,
        },
        {
          text: 'OneShot',
          correct: false,
        },
      ],
    },
    {
      id: '2.2-3',
      kind: 'single',
      prompt: "Что покажет приведённый ниже код?\n\n```python\nprint('Hello, it's me!')\n```",
      options: [
        {
          text: "Hello, it's me!",
          correct: false,
        },
        {
          text: "'Hello, it's me!'",
          correct: false,
        },
        {
          text: 'Hello, it',
          correct: false,
        },
        {
          text: 'Ошибку: строка закрывается раньше, на апострофе внутри текста',
          correct: true,
        },
      ],
    },
    {
      id: '2.2-4',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nx = 15\ny = 5\nprint(x * y - 10)\n```',
      answer: '65',
    },
    {
      id: '2.2-5',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nname = "Suetolog"\nsurname = "Pupkin"\nprint(name, surname)\n```',
      options: [
        {
          text: 'SuetologPupkin',
          correct: false,
        },
        {
          text: 'Suetolog Pupkin',
          correct: true,
        },
        {
          text: 'Suetolog, Pupkin',
          correct: false,
        },
        {
          text: 'name surname',
          correct: false,
        },
      ],
    },
    {
      id: '2.2-6',
      kind: 'multi',
      prompt: 'Какие строки кода выведут на экран текст `Привет мир`?',
      options: [
        {
          text: '`print("Привет мир")`',
          correct: true,
        },
        {
          text: "`print('Привет мир')`",
          correct: true,
        },
        {
          text: '`print("Привет", "мир")`',
          correct: true,
        },
        {
          text: '`print(Привет мир)`',
          correct: false,
        },
        {
          text: '`print("Привет" + "мир")`',
          correct: false,
        },
      ],
    },
    {
      id: '2.2-7',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = input()\nb = input()\nc = input()\nprint(c, a, b)\n```\n\n```pyin\nПермь\nКазань\nСочи\n```',
      options: [
        {
          text: 'Пермь Казань Сочи',
          correct: false,
        },
        {
          text: 'Сочи Пермь Казань',
          correct: true,
        },
        {
          text: 'c a b',
          correct: false,
        },
        {
          text: 'СочиПермьКазань',
          correct: false,
        },
      ],
    },
    {
      id: '2.2-8',
      kind: 'single',
      prompt:
        "Что покажет приведённый ниже код?\n\n```python\na = \"Don't worry\"\nb = 'Be happy'\nprint('a')\n```",
      options: [
        {
          text: "Don't worry",
          correct: false,
        },
        {
          text: 'a',
          correct: true,
        },
        {
          text: "'a'",
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '2.2-9',
      kind: 'single',
      prompt:
        'Пользователь ввёл с клавиатуры `5` в ответ на `x = input()`. Что окажется в переменной `x`?',
      options: [
        {
          text: 'Число 5',
          correct: false,
        },
        {
          text: 'Строка `"5"`',
          correct: true,
        },
        {
          text: 'Ничего, `input()` не принимает цифры',
          correct: false,
        },
        {
          text: 'Число 5.0',
          correct: false,
        },
      ],
    },
    {
      id: '2.2-10',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = 10\nb = 40\nprint(a, b, a + b)\n```',
      answer: '10 40 50',
    },
    {
      id: '2.2-11',
      kind: 'multi',
      prompt: 'Выберите верные утверждения о функции `input()`.',
      options: [
        {
          text: 'Останавливает программу и ждёт, пока пользователь что-то введёт и нажмёт Enter',
          correct: true,
        },
        {
          text: 'Всегда возвращает строку',
          correct: true,
        },
        {
          text: 'Текст в скобках, например `input("Как тебя зовут? ")`, выводится на экран как приглашение к вводу',
          correct: true,
        },
        {
          text: 'Текст приглашения тоже попадает в переменную вместе с ответом пользователя',
          correct: false,
        },
        {
          text: 'Если пользователь введёт цифры, `input()` вернёт число',
          correct: false,
        },
      ],
    },
    {
      id: '2.2-12',
      kind: 'input',
      prompt:
        'Сколько строк выведет приведённый ниже код?\n\n```python\nprint(1)\nprint(2, 3)\nprint("4 5 6")\nprint(7 + 8)\n```',
      answer: '4',
    },
    {
      id: '2.2-13',
      kind: 'code',
      prompt:
        '**Приветствие на ресепшене**\\\nЭлектронное табло в холле гостиницы приветствует гостя по имени. Администратор вводит имя гостя, а табло выводит приветствие.\\\nНапишите программу, которая читает имя гостя и выводит строку `Добро пожаловать, <имя>`.\n\n**Формат ввода**\\\nОдна строка: имя гостя.\n\n**Формат вывода**\\\nОдна строка: `Добро пожаловать,`, пробел и имя.',
      tests: [
        {
          input: 'Анна',
          output: 'Добро пожаловать, Анна',
          example: true,
        },
        {
          input: 'Пётр',
          output: 'Добро пожаловать, Пётр',
          example: false,
        },
        {
          input: 'Мария-Луиза',
          output: 'Добро пожаловать, Мария-Луиза',
          example: false,
        },
        {
          input: 'Ли',
          output: 'Добро пожаловать, Ли',
          example: false,
        },
      ],
    },
    {
      id: '2.2-14',
      kind: 'code',
      prompt:
        '**Бейдж участника конференции**\\\nДля конференции печатают бейджи. Участник при регистрации вводит имя, фамилию и город, а на бейдже это должно быть в две строки: сначала фамилия и имя, ниже город.\\\nНапишите программу, которая читает имя, фамилию и город и выводит текст бейджа.\n\n**Формат ввода**\\\nТри строки: имя, фамилия, город.\n\n**Формат вывода**\\\nДве строки:\n- `Участник: <фамилия> <имя>`\n- `Город: <город>`',
      tests: [
        {
          input: 'Иван\nПетров\nКазань',
          output: 'Участник: Петров Иван\nГород: Казань',
          example: true,
        },
        {
          input: 'Анна\nСмирнова\nМосква',
          output: 'Участник: Смирнова Анна\nГород: Москва',
          example: false,
        },
        {
          input: 'Тимур\nЛи\nНовосибирск',
          output: 'Участник: Ли Тимур\nГород: Новосибирск',
          example: false,
        },
      ],
    },
    {
      id: '2.2-15',
      kind: 'code',
      prompt:
        '**Обратный билет**\\\nПассажир купил билет из одного города в другой и хочет сразу оформить обратный. Программа кассы получает город отправления и город прибытия и печатает маршрут обратного билета: города меняются местами.\\\nНапишите программу, которая читает два города и выводит маршрут обратного билета.\n\n**Формат ввода**\\\nДве строки: город отправления, город прибытия.\n\n**Формат вывода**\\\nОдна строка: `Обратный билет: <город прибытия> - <город отправления>` (между городами пробел, дефис, пробел).',
      tests: [
        {
          input: 'Москва\nКазань',
          output: 'Обратный билет: Казань - Москва',
          example: true,
        },
        {
          input: 'Санкт-Петербург\nСочи',
          output: 'Обратный билет: Сочи - Санкт-Петербург',
          example: false,
        },
        {
          input: 'Омск\nТомск',
          output: 'Обратный билет: Томск - Омск',
          example: false,
        },
      ],
    },
    {
      id: '2.2-16',
      kind: 'code',
      prompt:
        '**Запись в библиотеку**\\\nТерминал записи в библиотеку сам подсказывает читателю, что вводить: перед каждым вводом он показывает вопрос, а в конце печатает подтверждение.\\\nНапишите программу, которая спрашивает имя с приглашением `Ваше имя: `, затем класс с приглашением `Ваш класс: ` и выводит строку `Читательский билет: <имя>, <класс> класс`.\n\n**Дополнительная информация**\\\nПриглашения пишите внутри скобок `input()`, а не отдельным `print()`. После каждого ответа читатель нажимает Enter, поэтому в выводе каждое приглашение стоит на своей строке.\n\n**Формат ввода**\\\nДве строки: имя, класс.\n\n**Формат вывода**\\\nТри строки: приглашение `Ваше имя:`, приглашение `Ваш класс:` и строка `Читательский билет: <имя>, <класс> класс`.',
      tests: [
        {
          input: 'Анна\n10',
          output: 'Ваше имя:\nВаш класс:\nЧитательский билет: Анна, 10 класс',
          example: true,
        },
        {
          input: 'Пётр\n11',
          output: 'Ваше имя:\nВаш класс:\nЧитательский билет: Пётр, 11 класс',
          example: false,
        },
        {
          input: 'Мария-Луиза\n9',
          output: 'Ваше имя:\nВаш класс:\nЧитательский билет: Мария-Луиза, 9 класс',
          example: false,
        },
      ],
    },
  ],
  '3.1': [
    {
      id: '3.1-1',
      kind: 'single',
      prompt: 'Что такое тип данных?',
      options: [
        {
          text: 'Вид значения, от которого зависит, что с этим значением можно делать',
          correct: true,
        },
        {
          text: 'Имя переменной',
          correct: false,
        },
        {
          text: 'Количество символов в значении',
          correct: false,
        },
        {
          text: 'Способ вывести значение на экран',
          correct: false,
        },
      ],
    },
    {
      id: '3.1-2',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(type(3.14))\n```',
      options: [
        {
          text: "`<class 'int'>`",
          correct: false,
        },
        {
          text: "`<class 'float'>`",
          correct: true,
        },
        {
          text: "`<class 'str'>`",
          correct: false,
        },
        {
          text: '`3.14`',
          correct: false,
        },
      ],
    },
    {
      id: '3.1-3',
      kind: 'multi',
      prompt: 'Какие из значений являются строками (`str`)?',
      options: [
        {
          text: '`"15"`',
          correct: true,
        },
        {
          text: '`""`',
          correct: true,
        },
        {
          text: '`"True"`',
          correct: true,
        },
        {
          text: '`15`',
          correct: false,
        },
        {
          text: '`2.0`',
          correct: false,
        },
        {
          text: '`True`',
          correct: false,
        },
      ],
    },
    {
      id: '3.1-4',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\njars = 15\njars = "Пятнадцать"\nprint(jars + 10)\n```',
      options: [
        {
          text: '25',
          correct: false,
        },
        {
          text: 'Пятнадцать10',
          correct: false,
        },
        {
          text: '1510',
          correct: false,
        },
        {
          text: 'Ошибку `TypeError`: строку нельзя сложить с числом',
          correct: true,
        },
      ],
    },
    {
      id: '3.1-5',
      kind: 'input',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(type("2026"))\n```',
      answer: "<class 'str'>",
    },
    {
      id: '3.1-6',
      kind: 'single',
      prompt: 'Как Python узнаёт тип значения?',
      options: [
        {
          text: 'Тип нужно указывать вручную перед каждой переменной',
          correct: false,
        },
        {
          text: 'Определяет сам, по тому, как значение записано',
          correct: true,
        },
        {
          text: 'По имени переменной',
          correct: false,
        },
        {
          text: 'Спрашивает у пользователя при запуске',
          correct: false,
        },
      ],
    },
    {
      id: '3.1-7',
      kind: 'multi',
      prompt: 'Какие из значений имеют тип `int`?',
      options: [
        {
          text: '`15`',
          correct: true,
        },
        {
          text: '`-3`',
          correct: true,
        },
        {
          text: '`0`',
          correct: true,
        },
        {
          text: '`2.0`',
          correct: false,
        },
        {
          text: '`"7"`',
          correct: false,
        },
        {
          text: '`3.14`',
          correct: false,
        },
      ],
    },
    {
      id: '3.1-8',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nage = 17\nage = "семнадцать"\nprint(type(age))\n```',
      options: [
        {
          text: "`<class 'int'>`",
          correct: false,
        },
        {
          text: "`<class 'str'>`",
          correct: true,
        },
        {
          text: 'Ошибку: у переменной нельзя менять тип',
          correct: false,
        },
        {
          text: "`<class 'int'>` и `<class 'str'>`",
          correct: false,
        },
      ],
    },
    {
      id: '3.1-9',
      kind: 'single',
      prompt: 'От какого английского слова происходит название типа `int`?',
      options: [
        {
          text: 'interest',
          correct: false,
        },
        {
          text: 'interval',
          correct: false,
        },
        {
          text: 'integer',
          correct: true,
        },
        {
          text: 'input',
          correct: false,
        },
      ],
    },
    {
      id: '3.1-10',
      kind: 'input',
      prompt:
        'Сколько значений из списка ниже имеют тип `float`?\n\n`3.14`, `-0.5`, `2.0`, `2`, `"2.5"`',
      answer: '3',
    },
    {
      id: '3.1-11',
      kind: 'multi',
      prompt: 'Выберите верные утверждения.',
      options: [
        {
          text: 'Тип есть у значения, а переменная указывает на значение, которое ей присвоили последним',
          correct: true,
        },
        {
          text: 'Знак `+` у чисел означает сложение, а у строк склеивание',
          correct: true,
        },
        {
          text: 'Если в выражении встретились число и строка, Python сам угадает, что имелось в виду',
          correct: false,
        },
        {
          text: 'Тип `bool` назван в честь математика Джорджа Буля',
          correct: true,
        },
        {
          text: '`"2026"` это число, потому что состоит из одних цифр',
          correct: false,
        },
      ],
    },
    {
      id: '3.1-12',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nx = 5\nx = "5"\nx = 5.0\nprint(type(x))\n```',
      answer: "<class 'float'>",
    },
  ],
  '3.2': [
    {
      id: '3.2-1',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(10 / 2)\n```',
      options: [
        {
          text: '5',
          correct: false,
        },
        {
          text: '5.0',
          correct: true,
        },
        {
          text: '0',
          correct: false,
        },
        {
          text: '2',
          correct: false,
        },
      ],
    },
    {
      id: '3.2-2',
      kind: 'input',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(17 // 5, 17 % 5)\n```',
      answer: '3 2',
    },
    {
      id: '3.2-3',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(2 + 3 * 4)\n```',
      options: [
        {
          text: '20',
          correct: false,
        },
        {
          text: '14',
          correct: true,
        },
        {
          text: '24',
          correct: false,
        },
        {
          text: '9',
          correct: false,
        },
      ],
    },
    {
      id: '3.2-4',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(2 * 3 ** 2 - 1)\n```',
      options: [
        {
          text: '35',
          correct: false,
        },
        {
          text: '11',
          correct: false,
        },
        {
          text: '17',
          correct: true,
        },
        {
          text: '25',
          correct: false,
        },
      ],
    },
    {
      id: '3.2-5',
      kind: 'multi',
      prompt: 'Результат каких выражений имеет тип `float`?',
      options: [
        {
          text: '`10 / 2`',
          correct: true,
        },
        {
          text: '`3 + 0.5`',
          correct: true,
        },
        {
          text: '`4 * 1.0`',
          correct: true,
        },
        {
          text: '`7 // 2`',
          correct: false,
        },
        {
          text: '`2 ** 3`',
          correct: false,
        },
        {
          text: '`9 % 4`',
          correct: false,
        },
      ],
    },
    {
      id: '3.2-6',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nn = 2026\nprint(n % 10 + n // 10)\n```',
      answer: '208',
    },
    {
      id: '3.2-7',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nmillion = 1_000_000\nprint(million)\n```',
      options: [
        {
          text: '1_000_000',
          correct: false,
        },
        {
          text: '1000000',
          correct: true,
        },
        {
          text: '1 000 000',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '3.2-8',
      kind: 'single',
      prompt: 'Как в Python правильно записать число «три целых четырнадцать сотых»?',
      options: [
        {
          text: '`3,14`',
          correct: false,
        },
        {
          text: '`3.14`',
          correct: true,
        },
        {
          text: '`3 14`',
          correct: false,
        },
        {
          text: '`"3.14"`',
          correct: false,
        },
      ],
    },
    {
      id: '3.2-9',
      kind: 'multi',
      prompt: 'Какие условия верно проверяют, что целое число `n` чётное?',
      options: [
        {
          text: '`n % 2 == 0`',
          correct: true,
        },
        {
          text: '`n % 2 != 1`',
          correct: true,
        },
        {
          text: '`n // 2 == 0`',
          correct: false,
        },
        {
          text: '`n / 2 == 0`',
          correct: false,
        },
        {
          text: '`n % 2 == 1`',
          correct: false,
        },
      ],
    },
    {
      id: '3.2-10',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = 17 // (23 % 7)\nb = 34 % a * 5 - 29 % 4 * 3\nprint(a + b)\n```',
      answer: '15',
    },
    {
      id: '3.2-11',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(0.1 + 0.2)\n```',
      options: [
        {
          text: '0.3',
          correct: false,
        },
        {
          text: '0.30000000000000004',
          correct: true,
        },
        {
          text: '0.03',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '3.2-12',
      kind: 'input',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint((2 + 3) ** 2 // 4)\n```',
      answer: '6',
    },
    {
      id: '3.2-13',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(-10 ** 2)\n```',
      options: [
        {
          text: '100',
          correct: false,
        },
        {
          text: '-100',
          correct: true,
        },
        {
          text: '20',
          correct: false,
        },
        {
          text: '-20',
          correct: false,
        },
      ],
    },
    {
      id: '3.2-14',
      kind: 'code',
      prompt:
        '**Ремонт комнаты**\\\nДля ремонта прямоугольной комнаты `a` на `b` метров нужно купить плинтус по периметру и ламинат по площади пола.\\\nВыведите периметр, а на следующей строке площадь комнаты.\n\n**Дополнительная информация**\\\nЧисло из строки ввода получается так: `a = int(input())` (подробнее о преобразовании в параграфе 3.5).\n\n**Формат ввода**\\\nДве строки: `a` и `b` (целые положительные).\n\n**Формат вывода**\\\nДве строки: периметр и площадь (целые числа).',
      tests: [
        {
          input: '5\n4',
          output: '18\n20',
          example: true,
        },
        {
          input: '1\n1',
          output: '4\n1',
          example: false,
        },
        {
          input: '12\n7',
          output: '38\n84',
          example: false,
        },
        {
          input: '100\n3',
          output: '206\n300',
          example: false,
        },
      ],
    },
    {
      id: '3.2-15',
      kind: 'code',
      prompt:
        '**Упаковка на складе**\\\nНа склад привезли `items` банок краски. В коробку помещается ровно `size` банок. Полные коробки отправят в магазин, а оставшиеся банки останутся на складе.\\\nВыведите, сколько получится полных коробок, а на следующей строке, сколько банок останется.\n\n**Дополнительная информация**\\\nЧисло из строки ввода получается так: `a = int(input())` (подробнее о преобразовании в параграфе 3.5).\n\n**Формат ввода**\\\nДве строки: `items` (целое неотрицательное) и `size` (целое положительное).\n\n**Формат вывода**\\\nДва целых числа на разных строках.',
      tests: [
        {
          input: '100\n12',
          output: '8\n4',
          example: true,
        },
        {
          input: '36\n12',
          output: '3\n0',
          example: false,
        },
        {
          input: '5\n12',
          output: '0\n5',
          example: false,
        },
        {
          input: '0\n3',
          output: '0\n0',
          example: false,
        },
      ],
    },
    {
      id: '3.2-16',
      kind: 'code',
      prompt:
        '**Банкомат**\\\nБанкомат выдаёт деньги купюрами 5000, 1000 и 100 рублей и старается выдать как можно меньше купюр: сначала самыми крупными, затем 1000, затем 100.\\\nВыведите, сколько будет купюр каждого номинала. Сумма всегда кратна 100.\n\n**Дополнительная информация**\\\nЧисло из строки ввода получается так: `a = int(input())` (подробнее о преобразовании в параграфе 3.5).\n\n**Формат ввода**\\\nОдна строка: сумма (целое, кратно 100).\n\n**Формат вывода**\\\nТри строки: число купюр по 5000, по 1000, по 100.',
      tests: [
        {
          input: '17300',
          output: '3\n2\n3',
          example: true,
        },
        {
          input: '100',
          output: '0\n0\n1',
          example: false,
        },
        {
          input: '5000',
          output: '1\n0\n0',
          example: false,
        },
        {
          input: '9900',
          output: '1\n4\n9',
          example: false,
        },
        {
          input: '26000',
          output: '5\n1\n0',
          example: false,
        },
      ],
    },
    {
      id: '3.2-17',
      kind: 'code',
      prompt:
        '**Средняя цена**\\\nПокупатель сравнивает цену товара в двух магазинах и хочет знать среднюю цену. Выведите среднее арифметическое двух цен.\n\n**Дополнительная информация**\\\nИспользуйте обычное деление `/`, поэтому ответ будет дробным числом, даже если делится нацело.\\\nЧисло из строки ввода получается так: `a = int(input())` (подробнее о преобразовании в параграфе 3.5).\n\n**Формат ввода**\\\nДве строки: две цены (целые).\n\n**Формат вывода**\\\nОдно число в том виде, в каком его печатает Python (например, `1250.0`).',
      tests: [
        {
          input: '1200\n1300',
          output: '1250.0',
          example: true,
        },
        {
          input: '99\n100',
          output: '99.5',
          example: false,
        },
        {
          input: '0\n0',
          output: '0.0',
          example: false,
        },
        {
          input: '1\n4',
          output: '2.5',
          example: false,
        },
      ],
    },
    {
      id: '3.2-18',
      kind: 'code',
      prompt:
        '**Средняя скорость поезда**\\\nПоезд проехал `distance` километров за `minutes` минут. Найдите среднюю скорость в километрах в час по формуле `distance * 60 / minutes` (именно в таком порядке действий).\n\n**Дополнительная информация**\\\nЧисло из строки ввода получается так: `a = int(input())` (подробнее о преобразовании в параграфе 3.5).\n\n**Формат ввода**\\\nДве строки: расстояние в километрах и время в минутах (целые положительные).\n\n**Формат вывода**\\\nОдно дробное число: скорость.',
      tests: [
        {
          input: '30\n40',
          output: '45.0',
          example: true,
        },
        {
          input: '120\n60',
          output: '120.0',
          example: false,
        },
        {
          input: '5\n4',
          output: '75.0',
          example: false,
        },
        {
          input: '700\n480',
          output: '87.5',
          example: false,
        },
      ],
    },
    {
      id: '3.2-19',
      kind: 'code',
      prompt:
        '**Сколько паролей можно составить**\\\nСпециалист по безопасности оценивает стойкость паролей. Если в пароле `length` символов, и каждый символ выбирается из `letters` вариантов, всего различных паролей `letters` в степени `length`.\\\nВыведите это число. Python работает с целыми числами любой длины, так что ответ может быть очень большим.\n\n**Дополнительная информация**\\\nЧисло из строки ввода получается так: `a = int(input())` (подробнее о преобразовании в параграфе 3.5).\n\n**Формат ввода**\\\nДве строки: число вариантов символа и длина пароля (целые положительные).\n\n**Формат вывода**\\\nОдно целое число.',
      tests: [
        {
          input: '10\n4',
          output: '10000',
          example: true,
        },
        {
          input: '26\n8',
          output: '208827064576',
          example: false,
        },
        {
          input: '62\n12',
          output: '3226266762397899821056',
          example: false,
        },
        {
          input: '2\n1',
          output: '2',
          example: false,
        },
      ],
    },
    {
      id: '3.2-20',
      kind: 'code',
      prompt:
        '**Градусы для американского прогноза**\\\nВ американском прогнозе погоды температура указана в градусах Фаренгейта. Чтобы перевести из Цельсия, нужно умножить на 9, поделить на 5 и прибавить 32. Табло показывает только целые градусы, поэтому деление целочисленное: формула `celsius * 9 // 5 + 32` (именно в таком порядке).\\\nВыведите температуру по Фаренгейту.\n\n**Дополнительная информация**\\\nЧисло из строки ввода получается так: `a = int(input())` (подробнее о преобразовании в параграфе 3.5).\n\n**Формат ввода**\\\nОдна строка: температура по Цельсию (целое неотрицательное).\n\n**Формат вывода**\\\nОдно целое число.',
      tests: [
        {
          input: '25',
          output: '77',
          example: true,
        },
        {
          input: '0',
          output: '32',
          example: false,
        },
        {
          input: '100',
          output: '212',
          example: false,
        },
        {
          input: '37',
          output: '98',
          example: false,
        },
        {
          input: '1',
          output: '33',
          example: false,
        },
      ],
    },
  ],
  '3.3': [
    {
      id: '3.3-1',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nword = "пере" + "мен" + "ная"\nprint(word)\n```',
      options: [
        {
          text: 'переменная',
          correct: true,
        },
        {
          text: 'пере мен ная',
          correct: false,
        },
        {
          text: '"пере" + "мен" + "ная"',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '3.3-2',
      kind: 'input',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint("ха" * 3)\n```',
      answer: 'хахаха',
    },
    {
      id: '3.3-3',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nname = "Маша"\nprint("Привет," + name + "!")\n```',
      options: [
        {
          text: 'Привет, Маша!',
          correct: false,
        },
        {
          text: 'Привет,Маша!',
          correct: true,
        },
        {
          text: 'Привет, Маша !',
          correct: false,
        },
        {
          text: 'Привет,name!',
          correct: false,
        },
      ],
    },
    {
      id: '3.3-4',
      kind: 'multi',
      prompt: 'Какие из записей являются корректными строками?',
      options: [
        {
          text: '`"Маша"`',
          correct: true,
        },
        {
          text: "`'Москва'`",
          correct: true,
        },
        {
          text: '`""`',
          correct: true,
        },
        {
          text: '`" "`',
          correct: true,
        },
        {
          text: '`"Москва\'`',
          correct: false,
        },
        {
          text: '`Москва`',
          correct: false,
        },
      ],
    },
    {
      id: '3.3-5',
      kind: 'input',
      prompt: "Что покажет приведённый ниже код?\n\n```python\nprint(('ка' + 'р' * 3) * 2)\n```",
      answer: 'каррркаррр',
    },
    {
      id: '3.3-6',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint("10" + "5")\n```',
      options: [
        {
          text: '15',
          correct: false,
        },
        {
          text: '105',
          correct: true,
        },
        {
          text: '10 5',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '3.3-7',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint("5" * 3)\n```',
      options: [
        {
          text: '15',
          correct: false,
        },
        {
          text: '555',
          correct: true,
        },
        {
          text: '5 5 5',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '3.3-8',
      kind: 'multi',
      prompt: 'Какие выражения приведут к ошибке?',
      options: [
        {
          text: '`"abc" - "c"`',
          correct: true,
        },
        {
          text: '`"abc" / 2`',
          correct: true,
        },
        {
          text: '`"abc" + 5`',
          correct: true,
        },
        {
          text: '`"abc" * 2`',
          correct: false,
        },
        {
          text: '`"a" + "b"`',
          correct: false,
        },
      ],
    },
    {
      id: '3.3-9',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\ns = "да"\ns = s + "нет"\ns = s + "да"\nprint(s)\n```',
      answer: 'данетда',
    },
    {
      id: '3.3-10',
      kind: 'single',
      prompt: 'Сколько символов в строке `""`?',
      options: [
        {
          text: '0',
          correct: true,
        },
        {
          text: '1',
          correct: false,
        },
        {
          text: '2',
          correct: false,
        },
        {
          text: 'Это не строка',
          correct: false,
        },
      ],
    },
    {
      id: '3.3-11',
      kind: 'input',
      prompt:
        "Что покажет приведённый ниже код?\n\n```python\nstr1 = '1'\nstr2 = str1 + '2' + str1\nstr3 = str2 + '3' + str2\nprint(str3)\n```",
      answer: '1213121',
    },
    {
      id: '3.3-12',
      kind: 'multi',
      prompt: 'Выберите верные утверждения.',
      options: [
        {
          text: 'Открывающая и закрывающая кавычки строки должны быть одинаковыми',
          correct: true,
        },
        {
          text: 'При склеивании строк через `+` между ними автоматически ставится пробел',
          correct: false,
        },
        {
          text: 'Строку можно умножить на целое число, и она повторится столько раз',
          correct: true,
        },
        {
          text: '`" "` и `""` это одна и та же строка',
          correct: false,
        },
        {
          text: '`"2026"` это строка, а не число',
          correct: true,
        },
      ],
    },
    {
      id: '3.3-13',
      kind: 'code',
      prompt:
        '**Рабочая почта сотрудника**\\\nВ школе каждому учителю создают рабочую почту: логин учителя, затем `@school.ru`.\\\nНапишите программу, которая читает логин и выводит адрес почты.\n\n**Формат ввода**\\\nОдна строка: логин (латинские буквы, цифры, точки, без пробелов).\n\n**Формат вывода**\\\nОдна строка: адрес почты.',
      tests: [
        {
          input: 'ivanova',
          output: 'ivanova@school.ru',
          example: true,
        },
        {
          input: 'a.petrov',
          output: 'a.petrov@school.ru',
          example: false,
        },
        {
          input: 'math2026',
          output: 'math2026@school.ru',
          example: false,
        },
        {
          input: 'x',
          output: 'x@school.ru',
          example: false,
        },
      ],
    },
    {
      id: '3.3-14',
      kind: 'code',
      prompt:
        '**Путь к файлу**\\\nПрограмма резервного копирования собирает путь к файлу из трёх частей: папки, имени файла и расширения. Между папкой и именем ставится `/`, между именем и расширением точка.\\\nНапишите программу, которая читает папку, имя файла и расширение и выводит полный путь.\n\n**Формат ввода**\\\nТри строки: папка, имя файла, расширение (без точки).\n\n**Формат вывода**\\\nОдна строка: `<папка>/<имя>.<расширение>`.',
      tests: [
        {
          input: 'Documents\nreport\ntxt',
          output: 'Documents/report.txt',
          example: true,
        },
        {
          input: 'D:/Учёба/ЕГЭ\nвариант_7\npy',
          output: 'D:/Учёба/ЕГЭ/вариант_7.py',
          example: false,
        },
        {
          input: 'photos\nIMG_0042\njpg',
          output: 'photos/IMG_0042.jpg',
          example: false,
        },
      ],
    },
    {
      id: '3.3-15',
      kind: 'code',
      prompt:
        '**Кричалка болельщиков**\\\nБолельщики хотят вывести на экран стадиона кричалку: фраза `Вперёд, <команда>!` повторяется три раза через пробел.\\\nНапишите программу, которая читает название команды и выводит кричалку.\n\n**Дополнительная информация**\\\nПостарайтесь использовать умножение строки на число.\n\n**Формат ввода**\\\nОдна строка: название команды.\n\n**Формат вывода**\\\nОдна строка: три фразы `Вперёд, <команда>!` через один пробел, без пробела в конце.',
      tests: [
        {
          input: 'Спартак',
          output: 'Вперёд, Спартак! Вперёд, Спартак! Вперёд, Спартак!',
          example: true,
        },
        {
          input: 'Зенит',
          output: 'Вперёд, Зенит! Вперёд, Зенит! Вперёд, Зенит!',
          example: false,
        },
        {
          input: 'ЦСКА',
          output: 'Вперёд, ЦСКА! Вперёд, ЦСКА! Вперёд, ЦСКА!',
          example: false,
        },
        {
          input: 'Ак Барс',
          output: 'Вперёд, Ак Барс! Вперёд, Ак Барс! Вперёд, Ак Барс!',
          example: false,
        },
      ],
    },
  ],
  '3.4': [
    {
      id: '3.4-1',
      kind: 'single',
      prompt: 'Сколько значений у типа `bool`?',
      options: [
        {
          text: 'Одно',
          correct: false,
        },
        {
          text: 'Два',
          correct: true,
        },
        {
          text: 'Три',
          correct: false,
        },
        {
          text: 'Сколько угодно',
          correct: false,
        },
      ],
    },
    {
      id: '3.4-2',
      kind: 'multi',
      prompt: 'Какие записи являются значениями типа `bool`?',
      options: [
        {
          text: '`True`',
          correct: true,
        },
        {
          text: '`False`',
          correct: true,
        },
        {
          text: '`true`',
          correct: false,
        },
        {
          text: '`"True"`',
          correct: false,
        },
        {
          text: '`FALSE`',
          correct: false,
        },
      ],
    },
    {
      id: '3.4-3',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(5 > 3)\n```',
      options: [
        {
          text: 'True',
          correct: true,
        },
        {
          text: 'False',
          correct: false,
        },
        {
          text: '5',
          correct: false,
        },
        {
          text: '2',
          correct: false,
        },
      ],
    },
    {
      id: '3.4-4',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nage = 17\nis_adult = age >= 18\nprint(is_adult)\n```',
      options: [
        {
          text: 'True',
          correct: false,
        },
        {
          text: 'False',
          correct: true,
        },
        {
          text: '17',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '3.4-5',
      kind: 'input',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(10 == 10)\n```',
      answer: 'True',
    },
    {
      id: '3.4-6',
      kind: 'single',
      prompt: 'Чем отличаются `=` и `==`?',
      options: [
        {
          text: 'Ничем, это два способа записать одно и то же',
          correct: false,
        },
        {
          text: '`=` присваивает значение, а `==` проверяет, равны ли значения',
          correct: true,
        },
        {
          text: '`=` проверяет равенство, а `==` присваивает значение',
          correct: false,
        },
        {
          text: '`==` используется только для строк',
          correct: false,
        },
      ],
    },
    {
      id: '3.4-7',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(type("True"))\n```',
      options: [
        {
          text: "`<class 'bool'>`",
          correct: false,
        },
        {
          text: "`<class 'str'>`",
          correct: true,
        },
        {
          text: '`True`',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '3.4-8',
      kind: 'input',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nx = 7\nprint(x * 2 > 15)\n```',
      answer: 'False',
    },
    {
      id: '3.4-9',
      kind: 'multi',
      prompt: 'Какие выражения дают `True`?',
      options: [
        {
          text: '`5 > 3`',
          correct: true,
        },
        {
          text: '`10 == 10`',
          correct: true,
        },
        {
          text: '`3 >= 3`',
          correct: true,
        },
        {
          text: '`5 < 3`',
          correct: false,
        },
        {
          text: '`2 == 3`',
          correct: false,
        },
      ],
    },
    {
      id: '3.4-10',
      kind: 'single',
      prompt: 'Что произойдёт при выполнении строки `is_ready = true`?',
      options: [
        {
          text: 'В переменную запишется `True`',
          correct: false,
        },
        {
          text: 'В переменную запишется строка `"true"`',
          correct: false,
        },
        {
          text: 'Ошибка: Python не знает слова `true` с маленькой буквы',
          correct: true,
        },
        {
          text: 'В переменную запишется `False`',
          correct: false,
        },
      ],
    },
    {
      id: '3.4-11',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = 4\nb = a + 1\nprint(b == 5)\n```',
      answer: 'True',
    },
    {
      id: '3.4-12',
      kind: 'multi',
      prompt: 'Выберите верные утверждения.',
      options: [
        {
          text: '`True` и `False` пишутся с заглавной буквы и без кавычек',
          correct: true,
        },
        {
          text: 'Результат сравнения можно сохранить в переменную',
          correct: true,
        },
        {
          text: 'Логические значения нужны, чтобы программа могла принимать решения',
          correct: true,
        },
        {
          text: '`"False"` в кавычках тоже логическое значение',
          correct: false,
        },
        {
          text: 'Один знак `=` проверяет, равны ли значения',
          correct: false,
        },
      ],
    },
    {
      id: '3.4-13',
      kind: 'code',
      prompt:
        '**Продажа билета на фильм 18+**\\\nКасса кинотеатра проверяет, можно ли продать билет на фильм с рейтингом 18+. Выведите `True`, если зрителю 18 лет или больше, иначе `False`.\n\n**Дополнительная информация**\\\nЧисло из строки ввода получается так: `a = int(input())` (подробнее о преобразовании в параграфе 3.5).\n\n**Формат ввода**\\\nОдна строка: возраст (целое неотрицательное).\n\n**Формат вывода**\\\n`True` или `False`.',
      tests: [
        {
          input: '17',
          output: 'False',
          example: true,
        },
        {
          input: '18',
          output: 'True',
          example: false,
        },
        {
          input: '45',
          output: 'True',
          example: false,
        },
        {
          input: '0',
          output: 'False',
          example: false,
        },
      ],
    },
    {
      id: '3.4-14',
      kind: 'code',
      prompt:
        '**Хватит ли денег на карте**\\\nПеред оплатой приложение банка проверяет, хватит ли на карте денег. Выведите `True`, если баланс не меньше цены покупки, иначе `False`.\n\n**Дополнительная информация**\\\nЧисло из строки ввода получается так: `a = int(input())` (подробнее о преобразовании в параграфе 3.5).\n\n**Формат ввода**\\\nДве строки: баланс и цена (целые неотрицательные).\n\n**Формат вывода**\\\n`True` или `False`.',
      tests: [
        {
          input: '1500\n2000',
          output: 'False',
          example: true,
        },
        {
          input: '2000\n2000',
          output: 'True',
          example: false,
        },
        {
          input: '10000\n1',
          output: 'True',
          example: false,
        },
        {
          input: '0\n1',
          output: 'False',
          example: false,
        },
      ],
    },
    {
      id: '3.4-15',
      kind: 'code',
      prompt:
        '**Место у окна**\\\nВ автобусе места у окна имеют чётные номера. Пассажир купил билет и хочет знать, сидит ли он у окна. Выведите `True`, если номер места чётный, иначе `False`.\n\n**Дополнительная информация**\\\nЧисло из строки ввода получается так: `a = int(input())` (подробнее о преобразовании в параграфе 3.5).\n\n**Формат ввода**\\\nОдна строка: номер места (целое положительное).\n\n**Формат вывода**\\\n`True` или `False`.',
      tests: [
        {
          input: '14',
          output: 'True',
          example: true,
        },
        {
          input: '7',
          output: 'False',
          example: false,
        },
        {
          input: '1',
          output: 'False',
          example: false,
        },
        {
          input: '50',
          output: 'True',
          example: false,
        },
      ],
    },
    {
      id: '3.4-16',
      kind: 'code',
      prompt:
        '**Сверка оплаты заказа**\\\nИнтернет-магазин сверяет сумму заказа и полученную оплату. Нужно вывести две проверки:\n1. оплачено ли ровно столько, сколько стоит заказ;\n2. остался ли долг, то есть сумма заказа больше оплаченной.\n\n**Дополнительная информация**\\\nЧисло из строки ввода получается так: `a = int(input())` (подробнее о преобразовании в параграфе 3.5).\n\n**Формат ввода**\\\nДве строки: сумма заказа и сколько оплачено (целые).\n\n**Формат вывода**\\\nДве строки, в каждой `True` или `False`.',
      tests: [
        {
          input: '3500\n3000',
          output: 'False\nTrue',
          example: true,
        },
        {
          input: '3500\n3500',
          output: 'True\nFalse',
          example: false,
        },
        {
          input: '3500\n4000',
          output: 'False\nFalse',
          example: false,
        },
        {
          input: '0\n0',
          output: 'True\nFalse',
          example: false,
        },
      ],
    },
  ],
  '3.5': [
    {
      id: '3.5-1',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = "100"\nb = "500"\nprint(a + b)\n```',
      options: [
        {
          text: '600',
          correct: false,
        },
        {
          text: '100500',
          correct: true,
        },
        {
          text: '100 500',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '3.5-2',
      kind: 'input',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(int("100") + int("500"))\n```',
      answer: '600',
    },
    {
      id: '3.5-3',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(int(3.9))\n```',
      options: [
        {
          text: '3',
          correct: true,
        },
        {
          text: '4',
          correct: false,
        },
        {
          text: '3.9',
          correct: false,
        },
        {
          text: '3.0',
          correct: false,
        },
      ],
    },
    {
      id: '3.5-4',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(int("3.5"))\n```',
      options: [
        {
          text: '3',
          correct: false,
        },
        {
          text: '4',
          correct: false,
        },
        {
          text: '3.5',
          correct: false,
        },
        {
          text: 'Ошибку `ValueError`',
          correct: true,
        },
      ],
    },
    {
      id: '3.5-5',
      kind: 'multi',
      prompt: 'Какие выражения дают `False`?',
      options: [
        {
          text: '`bool(0)`',
          correct: true,
        },
        {
          text: '`bool("")`',
          correct: true,
        },
        {
          text: '`bool("0")`',
          correct: false,
        },
        {
          text: '`bool(42)`',
          correct: false,
        },
        {
          text: '`bool(" ")`',
          correct: false,
        },
        {
          text: '`bool(-1)`',
          correct: false,
        },
      ],
    },
    {
      id: '3.5-6',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nprice = float("2.5")\nprint(price * 2)\n```',
      answer: '5.0',
    },
    {
      id: '3.5-7',
      kind: 'single',
      prompt: 'Какая строка считывает с клавиатуры целое число в переменную `n`?',
      options: [
        {
          text: '`n = int(input())`',
          correct: true,
        },
        {
          text: '`n = input(int())`',
          correct: false,
        },
        {
          text: '`n = input()`',
          correct: false,
        },
        {
          text: '`n = int(input)`',
          correct: false,
        },
      ],
    },
    {
      id: '3.5-8',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nscore = 100\nprint("Мой балл на ЕГЭ: " + score)\n```',
      options: [
        {
          text: 'Мой балл на ЕГЭ: 100',
          correct: false,
        },
        {
          text: 'Мой балл на ЕГЭ:100',
          correct: false,
        },
        {
          text: 'Ошибку `TypeError`',
          correct: true,
        },
        {
          text: 'Мой балл на ЕГЭ: score',
          correct: false,
        },
      ],
    },
    {
      id: '3.5-9',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nnum1 = 32\nnum2 = 33\nprint(str(num1) + str(num2))\n```',
      answer: '3233',
    },
    {
      id: '3.5-10',
      kind: 'multi',
      prompt: 'Какие вызовы приведут к ошибке?',
      options: [
        {
          text: '`int("123abc")`',
          correct: true,
        },
        {
          text: '`int("3.5")`',
          correct: true,
        },
        {
          text: '`float("5 + 5")`',
          correct: true,
        },
        {
          text: '`int("42")`',
          correct: false,
        },
        {
          text: '`float("7")`',
          correct: false,
        },
        {
          text: '`int(-3.9)`',
          correct: false,
        },
      ],
    },
    {
      id: '3.5-11',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = "7"\nint(a)\nprint(type(a))\n```',
      options: [
        {
          text: "`<class 'int'>`",
          correct: false,
        },
        {
          text: "`<class 'str'>`",
          correct: true,
        },
        {
          text: '`7`',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '3.5-12',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = input()\nb = input()\nprint(a + b)\n```\n\n```pyin\n2\n3\n```',
      answer: '23',
    },
    {
      id: '3.5-13',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(float(7), int(-3.9))\n```',
      options: [
        {
          text: '7.0 -3',
          correct: true,
        },
        {
          text: '7 -4',
          correct: false,
        },
        {
          text: '7.0 -4',
          correct: false,
        },
        {
          text: '7 -3.9',
          correct: false,
        },
      ],
    },
    {
      id: '3.5-14',
      kind: 'code',
      prompt:
        '**Сдача на кассе**\\\nПокупатель расплачивается наличными. Кассир вводит стоимость покупки и сумму, которую дал покупатель, а касса печатает сдачу.\\\nНапишите программу, которая читает два целых числа и выводит сдачу.\n\n**Формат ввода**\\\nДве строки: стоимость покупки, сумма от покупателя (целые числа в рублях, сумма от покупателя не меньше стоимости).\n\n**Формат вывода**\\\nОдна строка: `Сдача: <число>`.',
      tests: [
        {
          input: '1350\n2000',
          output: 'Сдача: 650',
          example: true,
        },
        {
          input: '499\n500',
          output: 'Сдача: 1',
          example: false,
        },
        {
          input: '700\n700',
          output: 'Сдача: 0',
          example: false,
        },
        {
          input: '12345\n15000',
          output: 'Сдача: 2655',
          example: false,
        },
      ],
    },
    {
      id: '3.5-15',
      kind: 'code',
      prompt:
        '**Время в пути**\\\nНавигатор считает время поездки в минутах, а показать его нужно в часах и минутах.\\\nНапишите программу, которая читает количество минут и выводит его в виде `<часы> ч <минуты> мин`.\n\n**Формат ввода**\\\nОдна строка: целое неотрицательное число минут.\n\n**Формат вывода**\\\nОдна строка: `<часы> ч <минуты> мин`.',
      tests: [
        {
          input: '155',
          output: '2 ч 35 мин',
          example: true,
        },
        {
          input: '45',
          output: '0 ч 45 мин',
          example: false,
        },
        {
          input: '60',
          output: '1 ч 0 мин',
          example: false,
        },
        {
          input: '0',
          output: '0 ч 0 мин',
          example: false,
        },
        {
          input: '1439',
          output: '23 ч 59 мин',
          example: false,
        },
      ],
    },
    {
      id: '3.5-16',
      kind: 'code',
      prompt:
        '**Сумма цифр ПИН-кода**\\\nБанк проверяет ПИН-коды: слишком простые коды с маленькой суммой цифр не разрешаются. Для проверки нужно посчитать сумму цифр четырёхзначного кода.\\\nНапишите программу, которая читает четырёхзначный ПИН-код (первая цифра не ноль) и выводит сумму его цифр.\n\n**Дополнительная информация**\\\nИспользуйте `//` и `%`.\n\n**Формат ввода**\\\nОдна строка: четырёхзначное число.\n\n**Формат вывода**\\\nОдно число: сумма цифр.',
      tests: [
        {
          input: '2026',
          output: '10',
          example: true,
        },
        {
          input: '1000',
          output: '1',
          example: false,
        },
        {
          input: '9999',
          output: '36',
          example: false,
        },
        {
          input: '1234',
          output: '10',
          example: false,
        },
        {
          input: '7051',
          output: '13',
          example: false,
        },
      ],
    },
    {
      id: '3.5-17',
      kind: 'code',
      prompt:
        '**Пицца на компанию**\\\nКомпания заказывает пиццу. В одной пицце 8 кусков, каждый человек съест `k` кусков. Нужно заказать наименьшее число пицц, чтобы всем хватило.\\\nНапишите программу, которая читает число людей и число кусков на человека и выводит, сколько пицц заказать.\n\n**Дополнительная информация**\\\nПодсказка: чтобы разделить `a` на `b` с округлением вверх, можно взять `(a + b - 1) // b`.\n\n**Формат ввода**\\\nДве строки: число людей, число кусков на человека (целые положительные числа).\n\n**Формат вывода**\\\nОдно число: количество пицц.',
      tests: [
        {
          input: '5\n3',
          output: '2',
          example: true,
        },
        {
          input: '4\n2',
          output: '1',
          example: false,
        },
        {
          input: '1\n1',
          output: '1',
          example: false,
        },
        {
          input: '8\n1',
          output: '1',
          example: false,
        },
        {
          input: '7\n5',
          output: '5',
          example: false,
        },
      ],
    },
    {
      id: '3.5-18',
      kind: 'code',
      prompt:
        '**Делим счёт в кафе**\\\nДрузья делят счёт в кафе поровну в целых рублях. Если поровну не делится, каждый платит одинаковую целую сумму, а несколько оставшихся рублей доплачивает тот, кто расплачивается картой.\\\nНапишите программу, которая читает сумму счёта и число друзей и выводит, сколько платит каждый и сколько рублей остаётся доплатить.\n\n**Формат ввода**\\\nДве строки: сумма счёта, число друзей (целые положительные числа).\n\n**Формат вывода**\\\nДве строки: `Каждый: <сумма>` и `Доплатить: <остаток>`.',
      tests: [
        {
          input: '3470\n4',
          output: 'Каждый: 867\nДоплатить: 2',
          example: true,
        },
        {
          input: '3000\n3',
          output: 'Каждый: 1000\nДоплатить: 0',
          example: false,
        },
        {
          input: '100\n7',
          output: 'Каждый: 14\nДоплатить: 2',
          example: false,
        },
        {
          input: '5\n6',
          output: 'Каждый: 0\nДоплатить: 5',
          example: false,
        },
      ],
    },
  ],
  '4.1': [
    {
      id: '4.1-1',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = 40\nif a > 50:\n    print("введенное число больше 50")\n```',
      options: [
        {
          text: 'введенное число больше 50',
          correct: false,
        },
        {
          text: 'Ничего не выведет',
          correct: true,
        },
        {
          text: 'False',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '4.1-2',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nlanguage = "english"\nif language == "english":\n    print("Hello")\nprint("End")\n```',
      options: [
        {
          text: 'Только Hello',
          correct: false,
        },
        {
          text: 'Только End',
          correct: false,
        },
        {
          text: 'Hello, а на следующей строке End',
          correct: true,
        },
        {
          text: 'Ничего не выведет',
          correct: false,
        },
      ],
    },
    {
      id: '4.1-3',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nlanguage = "russian"\nif language == "english":\n    print("Hello")\nelse:\n    print("Привет")\nprint("End")\n```',
      options: [
        {
          text: 'Hello, а на следующей строке End',
          correct: false,
        },
        {
          text: 'Привет, а на следующей строке End',
          correct: true,
        },
        {
          text: 'Только Привет',
          correct: false,
        },
        {
          text: 'Hello, Привет и End, каждое с новой строки',
          correct: false,
        },
      ],
    },
    {
      id: '4.1-4',
      kind: 'multi',
      prompt: 'Какие из операторов сравнения есть в Python?',
      options: [
        {
          text: '`>=`',
          correct: true,
        },
        {
          text: '`!=`',
          correct: true,
        },
        {
          text: '`==`',
          correct: true,
        },
        {
          text: '`=>`',
          correct: false,
        },
        {
          text: '`=<`',
          correct: false,
        },
        {
          text: '`<>`',
          correct: false,
        },
      ],
    },
    {
      id: '4.1-5',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = 10\nb = 20\nif a + b > 25:\n    print(a + b)\nelse:\n    print(a - b)\n```',
      answer: '30',
    },
    {
      id: '4.1-6',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nheight = 170\nif height > 160:\n    if height > 180:\n        print("Вы высокий")\n    else:\n        print("Вы среднего роста")\nelse:\n    print("Вы невысокий, но очень милый")\n```',
      options: [
        {
          text: 'Вы высокий',
          correct: false,
        },
        {
          text: 'Вы среднего роста',
          correct: true,
        },
        {
          text: 'Вы невысокий, но очень милый',
          correct: false,
        },
        {
          text: 'Вы среднего роста, а на следующей строке Вы невысокий, но очень милый',
          correct: false,
        },
      ],
    },
    {
      id: '4.1-7',
      kind: 'input',
      prompt:
        'Сколько строк выведет приведённый ниже код?\n\n```python\nscore = 85\nif score >= 80:\n    print("Отлично")\nif score >= 60:\n    print("Хорошо")\nif score >= 40:\n    print("Удовлетворительно")\nelse:\n    print("Плохо")\n```',
      answer: '3',
    },
    {
      id: '4.1-8',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nscore = 85\nif score >= 80:\n    print("Отлично")\nelif score >= 60:\n    print("Хорошо")\nelif score >= 40:\n    print("Удовлетворительно")\nelse:\n    print("Плохо")\n```',
      options: [
        {
          text: 'Отлично',
          correct: true,
        },
        {
          text: 'Хорошо',
          correct: false,
        },
        {
          text: 'Отлично, Хорошо и Удовлетворительно, каждое с новой строки',
          correct: false,
        },
        {
          text: 'Плохо',
          correct: false,
        },
      ],
    },
    {
      id: '4.1-9',
      kind: 'multi',
      prompt:
        'Какие сочетания блоков записаны корректно? Считайте, что условия и команды внутри блоков написаны правильно.',
      options: [
        {
          text: '`if`, затем `else`',
          correct: true,
        },
        {
          text: '`if` без `else`',
          correct: true,
        },
        {
          text: '`if`, затем несколько `elif`, затем `else`',
          correct: true,
        },
        {
          text: '`if`, затем несколько `elif` без `else`',
          correct: true,
        },
        {
          text: '`if`, затем `else`, затем `elif`',
          correct: false,
        },
        {
          text: '`elif` без `if` перед ним',
          correct: false,
        },
        {
          text: '`else` с условием, например `else x > 0:`',
          correct: false,
        },
      ],
    },
    {
      id: '4.1-10',
      kind: 'single',
      prompt:
        "Что покажет приведённый ниже код?\n\n```python\nangle = 89\nif angle < 90:\n    print('Меньше 90')\nelif angle > 180:\n    print('Больше 180')\nelif angle < 270:\n    print('Меньше 270')\n```",
      options: [
        {
          text: 'Меньше 90',
          correct: true,
        },
        {
          text: 'Меньше 270',
          correct: false,
        },
        {
          text: 'Меньше 90, а на следующей строке Меньше 270',
          correct: false,
        },
        {
          text: 'Ничего не выведет',
          correct: false,
        },
      ],
    },
    {
      id: '4.1-11',
      kind: 'input',
      prompt:
        "Сколько строк выведет приведённый ниже код?\n\n```python\nangle = 2\nif angle > 30:\n    print('Больше 30')\nelif angle < 60:\n    print('Меньше 60')\nif angle != 90:\n    print('Непрямой')\n```",
      answer: '2',
    },
    {
      id: '4.1-12',
      kind: 'single',
      prompt: 'К какому `if` относится `else` во вложенных условиях?',
      options: [
        {
          text: 'Всегда к самому первому `if` в программе',
          correct: false,
        },
        {
          text: 'К ближайшему `if` выше, независимо от отступов',
          correct: false,
        },
        {
          text: 'К тому `if`, который стоит с ним на одном уровне отступа',
          correct: true,
        },
        {
          text: 'Ко всем `if` сразу',
          correct: false,
        },
      ],
    },
    {
      id: '4.1-13',
      kind: 'multi',
      prompt: 'Выберите верные утверждения.',
      options: [
        {
          text: 'В цепочке `if`, `elif`, `else` срабатывает не больше одной ветки',
          correct: true,
        },
        {
          text: '`else` в конце каскада обязателен',
          correct: false,
        },
        {
          text: 'По отступу Python понимает, какие команды относятся к условию',
          correct: true,
        },
        {
          text: 'В одном блоке можно смешивать пробелы и табуляцию',
          correct: false,
        },
        {
          text: 'В конце строки с `if` ставится двоеточие',
          correct: true,
        },
        {
          text: 'Арифметика в условии выполняется раньше сравнения',
          correct: true,
        },
      ],
    },
    {
      id: '4.1-14',
      kind: 'code',
      prompt:
        '**Проходной балл**\\\nАбитуриент знает свою сумму баллов ЕГЭ и проходной балл на направление. Нужно сообщить, проходит ли он.\\\nНапишите программу, которая читает сумму баллов абитуриента и проходной балл. Если сумма не меньше проходного балла, выведите `Проходит`, иначе выведите `Не проходит` и сколько баллов не хватило.\n\n**Формат ввода**\\\nДве строки: сумма баллов, проходной балл (целые числа).\n\n**Формат вывода**\\\n`Проходит` или две строки: `Не проходит` и `Не хватило: <число>`.',
      tests: [
        {
          input: '241\n256',
          output: 'Не проходит\nНе хватило: 15',
          example: true,
        },
        {
          input: '270\n256',
          output: 'Проходит',
          example: false,
        },
        {
          input: '256\n256',
          output: 'Проходит',
          example: false,
        },
        {
          input: '255\n256',
          output: 'Не проходит\nНе хватило: 1',
          example: false,
        },
      ],
    },
    {
      id: '4.1-15',
      kind: 'code',
      prompt:
        '**Билет в музей**\\\nЦена билета в музей зависит от возраста посетителя:\n- до 7 лет включительно: `Бесплатно`;\n- от 8 до 17 лет: `Детский: 150`;\n- от 18 до 64 лет: `Взрослый: 500`;\n- от 65 лет: `Пенсионный: 200`.\n\nНапишите программу, которая читает возраст и выводит тип и цену билета.\n\n**Формат ввода**\\\nОдна строка: возраст (целое неотрицательное число).\n\n**Формат вывода**\\\nОдна строка из списка выше.',
      tests: [
        {
          input: '12',
          output: 'Детский: 150',
          example: true,
        },
        {
          input: '0',
          output: 'Бесплатно',
          example: false,
        },
        {
          input: '7',
          output: 'Бесплатно',
          example: false,
        },
        {
          input: '8',
          output: 'Детский: 150',
          example: false,
        },
        {
          input: '17',
          output: 'Детский: 150',
          example: false,
        },
        {
          input: '18',
          output: 'Взрослый: 500',
          example: false,
        },
        {
          input: '64',
          output: 'Взрослый: 500',
          example: false,
        },
        {
          input: '65',
          output: 'Пенсионный: 200',
          example: false,
        },
        {
          input: '90',
          output: 'Пенсионный: 200',
          example: false,
        },
      ],
    },
    {
      id: '4.1-16',
      kind: 'code',
      prompt:
        '**Високосный год**\\\nПриложение-календарь должно знать, сколько дней в феврале. Год високосный, если:\n- он делится на 400, или\n- он делится на 4, но не делится на 100.\n\nНапример, 2024 и 2000 високосные, а 1900 и 2026 нет.\\\nНапишите программу, которая читает год и выводит число дней в феврале этого года.\n\n**Дополнительная информация**\\\nИспользуйте каскад `if` / `elif` / `else`.\n\n**Формат ввода**\\\nОдна строка: год (целое положительное число).\n\n**Формат вывода**\\\nОдно число: `29` или `28`.',
      tests: [
        {
          input: '2024',
          output: '29',
          example: true,
        },
        {
          input: '2026',
          output: '28',
          example: false,
        },
        {
          input: '2000',
          output: '29',
          example: false,
        },
        {
          input: '1900',
          output: '28',
          example: false,
        },
        {
          input: '2100',
          output: '28',
          example: false,
        },
        {
          input: '4',
          output: '29',
          example: false,
        },
      ],
    },
    {
      id: '4.1-17',
      kind: 'code',
      prompt:
        '**Какой тариф выгоднее**\\\nОператор связи предлагает два тарифа:\n- тариф `A`: 300 рублей в месяц, в них входит 200 минут, каждая минута сверх пакета стоит 2 рубля;\n- тариф `B`: 500 рублей в месяц, в них входит 500 минут, каждая минута сверх пакета стоит 1 рубль.\n\nАбонент знает, сколько минут он говорит за месяц. Напишите программу, которая посчитает стоимость обоих тарифов и подскажет более выгодный.\n\n**Формат ввода**\\\nОдна строка: число минут за месяц (целое неотрицательное).\n\n**Формат вывода**\\\nОдна строка: `A <стоимость>` или `B <стоимость>` (буква латинская, после неё пробел и стоимость выгодного тарифа). Если тарифы стоят одинаково, выведите `Одинаково <стоимость>`.',
      tests: [
        {
          input: '250',
          output: 'A 400',
          example: true,
        },
        {
          input: '0',
          output: 'A 300',
          example: false,
        },
        {
          input: '350',
          output: 'B 500',
          example: false,
        },
        {
          input: '400',
          output: 'B 500',
          example: false,
        },
        {
          input: '600',
          output: 'B 600',
          example: false,
        },
        {
          input: '300',
          output: 'Одинаково 500',
          example: false,
        },
      ],
    },
    {
      id: '4.1-18',
      kind: 'code',
      prompt:
        '**Оценка за контрольную**\\\nУчитель проверяет онлайн-тест. Оценка ставится по проценту правильных ответов (процент считается как целая часть от `правильные * 100 / всего`):\n- от 85%: `5`;\n- от 65% до 84%: `4`;\n- от 45% до 64%: `3`;\n- меньше 45%: `2`.\n\nНапишите программу, которая читает число правильных ответов и общее число заданий и выводит процент и оценку.\n\n**Формат ввода**\\\nДве строки: число правильных ответов, общее число заданий (целые, всего заданий больше нуля, правильных не больше, чем всего).\n\n**Формат вывода**\\\nДве строки: `Процент: <число>` и `Оценка: <число>`.',
      tests: [
        {
          input: '17\n20',
          output: 'Процент: 85\nОценка: 5',
          example: true,
        },
        {
          input: '16\n20',
          output: 'Процент: 80\nОценка: 4',
          example: false,
        },
        {
          input: '13\n20',
          output: 'Процент: 65\nОценка: 4',
          example: false,
        },
        {
          input: '9\n20',
          output: 'Процент: 45\nОценка: 3',
          example: false,
        },
        {
          input: '8\n20',
          output: 'Процент: 40\nОценка: 2',
          example: false,
        },
        {
          input: '0\n7',
          output: 'Процент: 0\nОценка: 2',
          example: false,
        },
        {
          input: '11\n13',
          output: 'Процент: 84\nОценка: 4',
          example: false,
        },
      ],
    },
  ],
  '4.2': [
    {
      id: '4.2-1',
      kind: 'single',
      prompt: 'Когда выражение `a and b` равно `True`?',
      options: [
        {
          text: 'Когда верно хотя бы одно из условий',
          correct: false,
        },
        {
          text: 'Только когда верны оба условия',
          correct: true,
        },
        {
          text: 'Когда оба условия ложны',
          correct: false,
        },
        {
          text: 'Всегда',
          correct: false,
        },
      ],
    },
    {
      id: '4.2-2',
      kind: 'single',
      prompt:
        "Что покажет приведённый ниже код?\n\n```python\ncity = 'Казань'\nprint(city == 'Казань' or city == 'Москва')\n```",
      options: [
        {
          text: 'True',
          correct: true,
        },
        {
          text: 'False',
          correct: false,
        },
        {
          text: 'Казань',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
      ],
    },
    {
      id: '4.2-3',
      kind: 'input',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(True and not False)\n```',
      answer: 'True',
    },
    {
      id: '4.2-4',
      kind: 'multi',
      prompt: 'Какие выражения дают `True`?',
      options: [
        {
          text: '`True or False`',
          correct: true,
        },
        {
          text: '`not False`',
          correct: true,
        },
        {
          text: '`True and True`',
          correct: true,
        },
        {
          text: '`False and True`',
          correct: false,
        },
        {
          text: '`not True`',
          correct: false,
        },
        {
          text: '`False or False`',
          correct: false,
        },
      ],
    },
    {
      id: '4.2-5',
      kind: 'single',
      prompt: 'В каком порядке Python выполняет логические операторы, если скобок нет?',
      options: [
        {
          text: '`and`, `or`, `not`',
          correct: false,
        },
        {
          text: 'Слева направо, как записано',
          correct: false,
        },
        {
          text: '`not`, `and`, `or`',
          correct: true,
        },
        {
          text: '`or`, `and`, `not`',
          correct: false,
        },
      ],
    },
    {
      id: '4.2-6',
      kind: 'single',
      prompt: 'Что покажет приведённый ниже код?\n\n```python\nprint(True or False and False)\n```',
      options: [
        {
          text: 'True',
          correct: true,
        },
        {
          text: 'False',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
        {
          text: 'None',
          correct: false,
        },
      ],
    },
    {
      id: '4.2-7',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nmodel = int(input())\ncost = int(input())\nif model >= 16 and cost <= 100000:\n    print("Покупаем")\nelse:\n    print("Смотрим дальше")\n```\n\n```pyin\n15\n90000\n```',
      answer: 'Смотрим дальше',
    },
    {
      id: '4.2-8',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = 5\nb = 23\nc = 5\nif a != b != c:\n    print("Все числа различны")\nelse:\n    print("Не все числа различны")\n```',
      options: [
        {
          text: 'Все числа различны',
          correct: true,
        },
        {
          text: 'Не все числа различны',
          correct: false,
        },
        {
          text: 'Ошибку',
          correct: false,
        },
        {
          text: 'Ничего не выведет',
          correct: false,
        },
      ],
    },
    {
      id: '4.2-9',
      kind: 'multi',
      prompt: 'Какие условия равносильны условию `100 <= a < 1000`?',
      options: [
        {
          text: '`100 <= a and a < 1000`',
          correct: true,
        },
        {
          text: '`a >= 100 and a < 1000`',
          correct: true,
        },
        {
          text: '`not (a < 100 or a >= 1000)`',
          correct: true,
        },
        {
          text: '`100 <= a or a < 1000`',
          correct: false,
        },
        {
          text: '`a > 100 and a <= 1000`',
          correct: false,
        },
      ],
    },
    {
      id: '4.2-10',
      kind: 'single',
      prompt:
        'В каком порядке выполняется условие, в котором есть арифметика, сравнения и логические операторы?',
      options: [
        {
          text: 'Арифметика, сравнения, логические операторы',
          correct: true,
        },
        {
          text: 'Логические операторы, сравнения, арифметика',
          correct: false,
        },
        {
          text: 'Сравнения, арифметика, логические операторы',
          correct: false,
        },
        {
          text: 'Строго слева направо',
          correct: false,
        },
      ],
    },
    {
      id: '4.2-11',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = 7\nif a >= 2 and a <= 17:\n    b = 3\nelse:\n    b = 5\np = (a + b) * (a + b)\nprint(p)\n```',
      answer: '100',
    },
    {
      id: '4.2-12',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\na = 33\nif not (a > 33):\n    print("a меньше или равно 33")\nelse:\n    print("a больше 33")\n```',
      options: [
        {
          text: 'a меньше или равно 33',
          correct: true,
        },
        {
          text: 'a больше 33',
          correct: false,
        },
        {
          text: 'True',
          correct: false,
        },
        {
          text: 'Ничего не выведет',
          correct: false,
        },
      ],
    },
    {
      id: '4.2-13',
      kind: 'multi',
      prompt:
        "В программе определены переменные:\n\n```python\nriver1 = 'Кама'\nriver2 = 'Рейн'\n```\n\nКакие выражения дают `True`?",
      options: [
        {
          text: "`river1 == 'Кама' and river2 != 'Нил'`",
          correct: true,
        },
        {
          text: "`river1 == 'Нева' or river2 == 'Рейн'`",
          correct: true,
        },
        {
          text: "`not river1 == 'Кама'`",
          correct: false,
        },
        {
          text: "`river1 != 'Кама' or river2 != 'Рейн'`",
          correct: false,
        },
        {
          text: "`river1 == 'Кама' and not river2 == 'Рейн'`",
          correct: false,
        },
      ],
    },
    {
      id: '4.2-14',
      kind: 'code',
      prompt:
        '**Скидка в кино**\\\nКинотеатр продаёт билет со скидкой, если зрителю меньше 14 лет или 65 лет и больше, а также всем зрителям по средам.\\\nНапишите программу, которая читает возраст зрителя и день недели и сообщает, положена ли скидка.\n\n**Формат ввода**\\\nДве строки: возраст (целое число) и день недели строчными буквами (`понедельник`, `вторник`, `среда`, `четверг`, `пятница`, `суббота`, `воскресенье`).\n\n**Формат вывода**\\\n`Билет со скидкой` или `Полная цена`.',
      tests: [
        {
          input: '10\nпятница',
          output: 'Билет со скидкой',
          example: true,
        },
        {
          input: '30\nпятница',
          output: 'Полная цена',
          example: false,
        },
        {
          input: '30\nсреда',
          output: 'Билет со скидкой',
          example: false,
        },
        {
          input: '14\nсуббота',
          output: 'Полная цена',
          example: false,
        },
        {
          input: '65\nпонедельник',
          output: 'Билет со скидкой',
          example: false,
        },
        {
          input: '13\nвторник',
          output: 'Билет со скидкой',
          example: false,
        },
      ],
    },
    {
      id: '4.2-15',
      kind: 'code',
      prompt:
        '**Режим работы магазина**\\\nМагазин работает в будни (с понедельника по пятницу) с 9 до 21 часа, а в выходные (суббота и воскресенье) с 10 до 18 часов. Час открытия входит в рабочее время, час закрытия нет: в будни в 9:00 магазин уже открыт, а в 21:00 уже закрыт.\\\nНапишите программу, которая читает день недели и час и сообщает, открыт ли магазин.\n\n**Формат ввода**\\\nДве строки: день недели строчными буквами (как в задаче 1) и час (целое число от 0 до 23).\n\n**Формат вывода**\\\n`Открыто` или `Закрыто`.',
      tests: [
        {
          input: 'вторник\n20',
          output: 'Открыто',
          example: true,
        },
        {
          input: 'вторник\n21',
          output: 'Закрыто',
          example: false,
        },
        {
          input: 'среда\n9',
          output: 'Открыто',
          example: false,
        },
        {
          input: 'суббота\n9',
          output: 'Закрыто',
          example: false,
        },
        {
          input: 'суббота\n10',
          output: 'Открыто',
          example: false,
        },
        {
          input: 'воскресенье\n18',
          output: 'Закрыто',
          example: false,
        },
        {
          input: 'воскресенье\n17',
          output: 'Открыто',
          example: false,
        },
        {
          input: 'пятница\n8',
          output: 'Закрыто',
          example: false,
        },
      ],
    },
    {
      id: '4.2-16',
      kind: 'code',
      prompt:
        '**Треугольный участок**\\\nФермер хочет огородить треугольный участок тремя прямыми заборами заданной длины. Из трёх отрезков треугольник получится, только если каждый отрезок короче суммы двух других.\\\nНапишите программу, которая читает длины трёх заборов и определяет, получится ли участок, и если да, то какой:\n- `Равносторонний`, если все три стороны равны;\n- `Равнобедренный`, если равны ровно две стороны;\n- `Разносторонний`, если все стороны разные;\n- `Не получится`, если треугольник построить нельзя.\n\n**Формат ввода**\\\nТри строки: длины заборов в метрах (целые положительные числа).\n\n**Формат вывода**\\\nОдно слово или фраза из списка выше.',
      tests: [
        {
          input: '3\n4\n5',
          output: 'Разносторонний',
          example: true,
        },
        {
          input: '5\n5\n5',
          output: 'Равносторонний',
          example: false,
        },
        {
          input: '5\n5\n8',
          output: 'Равнобедренный',
          example: false,
        },
        {
          input: '8\n5\n5',
          output: 'Равнобедренный',
          example: false,
        },
        {
          input: '1\n2\n3',
          output: 'Не получится',
          example: false,
        },
        {
          input: '10\n1\n1',
          output: 'Не получится',
          example: false,
        },
        {
          input: '2\n7\n7',
          output: 'Равнобедренный',
          example: false,
        },
      ],
    },
    {
      id: '4.2-17',
      kind: 'code',
      prompt:
        '**Допуск к экзамену**\\\nСтудента допускают к экзамену, если у него нет долгов по оплате и при этом выполнено хотя бы одно из условий: посещаемость не ниже 70% или сданы все лабораторные работы.\\\nНапишите программу, которая читает посещаемость в процентах, число сданных лабораторных, общее число лабораторных и наличие долга и выводит решение.\n\n**Формат ввода**\\\nЧетыре строки: посещаемость (целое от 0 до 100), сдано лабораторных, всего лабораторных (целые), долг (`да` или `нет`).\n\n**Формат вывода**\\\n`Допущен` или `Не допущен`.',
      tests: [
        {
          input: '75\n3\n8\nнет',
          output: 'Допущен',
          example: true,
        },
        {
          input: '75\n8\n8\nда',
          output: 'Не допущен',
          example: false,
        },
        {
          input: '40\n8\n8\nнет',
          output: 'Допущен',
          example: false,
        },
        {
          input: '69\n7\n8\nнет',
          output: 'Не допущен',
          example: false,
        },
        {
          input: '70\n0\n5\nнет',
          output: 'Допущен',
          example: false,
        },
        {
          input: '100\n5\n5\nда',
          output: 'Не допущен',
          example: false,
        },
      ],
    },
  ],
  '5.1': [
    {
      id: '5.1-1',
      kind: 'input',
      prompt:
        "Сколько раз будет напечатан текст `Python` в результате выполнения приведённого ниже кода?\n\n```python\nfor i in range(6):\n    print('Python')\n```",
      answer: '6',
    },
    {
      id: '5.1-2',
      kind: 'single',
      prompt: 'Какие числа выдаёт `range(7)`?',
      options: [
        {
          text: '0, 1, 2, 3, 4, 5, 6',
          correct: true,
        },
        {
          text: '1, 2, 3, 4, 5, 6, 7',
          correct: false,
        },
        {
          text: '0, 1, 2, 3, 4, 5, 6, 7',
          correct: false,
        },
        {
          text: '7',
          correct: false,
        },
      ],
    },
    {
      id: '5.1-3',
      kind: 'single',
      prompt: 'Какие числа выдаёт `range(3, 11, 2)`?',
      options: [
        {
          text: '3, 5, 7, 9, 11',
          correct: false,
        },
        {
          text: '3, 5, 7, 9',
          correct: true,
        },
        {
          text: '3, 4, 5, 6, 7, 8, 9, 10',
          correct: false,
        },
        {
          text: '2, 4, 6, 8, 10',
          correct: false,
        },
      ],
    },
    {
      id: '5.1-4',
      kind: 'single',
      prompt: 'Какие числа выдаёт `range(10, 0, -2)`?',
      options: [
        {
          text: '10, 8, 6, 4, 2',
          correct: true,
        },
        {
          text: '10, 8, 6, 4, 2, 0',
          correct: false,
        },
        {
          text: '0, 2, 4, 6, 8, 10',
          correct: false,
        },
        {
          text: 'Ни одного числа',
          correct: false,
        },
      ],
    },
    {
      id: '5.1-5',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\ntotal = 0\nfor i in range(1, 6):\n    total += i\nprint(total)\n```',
      answer: '15',
    },
    {
      id: '5.1-6',
      kind: 'multi',
      prompt: 'С какими `range()` цикл `for` выполнится ровно 5 раз?',
      options: [
        {
          text: '`range(5)`',
          correct: true,
        },
        {
          text: '`range(1, 6)`',
          correct: true,
        },
        {
          text: '`range(0, 10, 2)`',
          correct: true,
        },
        {
          text: '`range(5, 0, -1)`',
          correct: true,
        },
        {
          text: '`range(1, 5)`',
          correct: false,
        },
        {
          text: '`range(0, 5, 2)`',
          correct: false,
        },
      ],
    },
    {
      id: '5.1-7',
      kind: 'single',
      prompt:
        'Сколько раз выполнится тело цикла?\n\n```python\nfor t in range(34, 19):\n    print("Этот текст выведен не будет")\n```',
      options: [
        {
          text: '0',
          correct: true,
        },
        {
          text: '15',
          correct: false,
        },
        {
          text: '19',
          correct: false,
        },
        {
          text: 'Бесконечно',
          correct: false,
        },
      ],
    },
    {
      id: '5.1-8',
      kind: 'single',
      prompt:
        'Какое число будет выведено последним?\n\n```python\nfor i in range(2, 10):\n    print(i)\n    if i > 5:\n        break\n```',
      options: [
        {
          text: '5',
          correct: false,
        },
        {
          text: '6',
          correct: true,
        },
        {
          text: '9',
          correct: false,
        },
        {
          text: '10',
          correct: false,
        },
      ],
    },
    {
      id: '5.1-9',
      kind: 'single',
      prompt:
        'Какие числа выведет приведённый ниже код (каждое с новой строки)?\n\n```python\nfor i in range(5):\n    if i == 3:\n        continue\n    print(i)\n```',
      options: [
        {
          text: '0, 1, 2',
          correct: false,
        },
        {
          text: '0, 1, 2, 4',
          correct: true,
        },
        {
          text: '0, 1, 2, 3, 4',
          correct: false,
        },
        {
          text: '3',
          correct: false,
        },
      ],
    },
    {
      id: '5.1-10',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nword = "абракадабра"\ncount = 0\nfor letter in word:\n    if letter == "р":\n        count += 1\nprint(count)\n```',
      answer: '2',
    },
    {
      id: '5.1-11',
      kind: 'multi',
      prompt: 'Выберите верные утверждения.',
      options: [
        {
          text: 'Каждое повторение тела цикла называется итерацией',
          correct: true,
        },
        {
          text: 'Правая граница в `range()` не включается',
          correct: true,
        },
        {
          text: 'Переменная цикла обязательно должна называться `i`',
          correct: false,
        },
        {
          text: '`break` пропускает только текущую итерацию, а цикл продолжается',
          correct: false,
        },
        {
          text: 'Цикл `for` может перебирать символы строки',
          correct: true,
        },
        {
          text: 'Если шаг в `range()` не указан, он равен 1',
          correct: true,
        },
      ],
    },
    {
      id: '5.1-12',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nresult = 0\nfor i in range(10):\n    if i % 2 == 0:\n        continue\n    result += i\nprint(result)\n```',
      answer: '25',
    },
    {
      id: '5.1-13',
      kind: 'single',
      prompt:
        'Чему равна переменная `letter` на третьей итерации цикла?\n\n```python\nfor letter in "Python":\n    print(letter)\n```',
      options: [
        {
          text: 'y',
          correct: false,
        },
        {
          text: 't',
          correct: true,
        },
        {
          text: 'h',
          correct: false,
        },
        {
          text: 'P',
          correct: false,
        },
      ],
    },
    {
      id: '5.1-14',
      kind: 'code',
      prompt:
        '**Шпаргалка по умножению**\\\nМладший брат учит таблицу умножения. Нужно напечатать ему шпаргалку для одного числа: умножение на числа от 1 до 10.\\\nНапишите программу, которая читает число `n` и выводит 10 строк вида `n x i = результат` (буква `x` латинская, вокруг `x` и `=` по пробелу).\n\n**Формат ввода**\\\nОдна строка: целое число `n`.\n\n**Формат вывода**\\\n10 строк.',
      tests: [
        {
          input: '7',
          output:
            '7 x 1 = 7\n7 x 2 = 14\n7 x 3 = 21\n7 x 4 = 28\n7 x 5 = 35\n7 x 6 = 42\n7 x 7 = 49\n7 x 8 = 56\n7 x 9 = 63\n7 x 10 = 70',
          example: true,
        },
        {
          input: '1',
          output:
            '1 x 1 = 1\n1 x 2 = 2\n1 x 3 = 3\n1 x 4 = 4\n1 x 5 = 5\n1 x 6 = 6\n1 x 7 = 7\n1 x 8 = 8\n1 x 9 = 9\n1 x 10 = 10',
          example: false,
        },
        {
          input: '12',
          output:
            '12 x 1 = 12\n12 x 2 = 24\n12 x 3 = 36\n12 x 4 = 48\n12 x 5 = 60\n12 x 6 = 72\n12 x 7 = 84\n12 x 8 = 96\n12 x 9 = 108\n12 x 10 = 120',
          example: false,
        },
        {
          input: '0',
          output:
            '0 x 1 = 0\n0 x 2 = 0\n0 x 3 = 0\n0 x 4 = 0\n0 x 5 = 0\n0 x 6 = 0\n0 x 7 = 0\n0 x 8 = 0\n0 x 9 = 0\n0 x 10 = 0',
          example: false,
        },
      ],
    },
    {
      id: '5.1-15',
      kind: 'code',
      prompt:
        '**Обратный отсчёт**\\\nПеред запуском ракеты табло показывает обратный отсчёт от `n` до 1, а затем слово `Пуск!`.\\\nНапишите программу, которая читает `n` и выводит отсчёт.\n\n**Дополнительная информация**\\\nИспользуйте `range` с отрицательным шагом.\n\n**Формат ввода**\\\nОдна строка: целое число `n` (от 1 до 20).\n\n**Формат вывода**\\\n`n` строк с числами от `n` до 1, затем строка `Пуск!`.',
      tests: [
        {
          input: '5',
          output: '5\n4\n3\n2\n1\nПуск!',
          example: true,
        },
        {
          input: '1',
          output: '1\nПуск!',
          example: false,
        },
        {
          input: '10',
          output: '10\n9\n8\n7\n6\n5\n4\n3\n2\n1\nПуск!',
          example: false,
        },
      ],
    },
    {
      id: '5.1-16',
      kind: 'code',
      prompt:
        '**Выручка за неделю**\\\nВладелец кофейни каждый вечер записывает дневную выручку. В конце недели он хочет знать общую выручку за 7 дней и номер самого прибыльного дня (дни нумеруются с 1). Если таких дней несколько, нужен самый первый.\\\nНапишите программу, которая читает 7 чисел и выводит итог.\n\n**Формат ввода**\\\n7 строк: выручка за каждый день (целые неотрицательные числа).\n\n**Формат вывода**\\\nДве строки: `Итого: <сумма>` и `Лучший день: <номер>`.',
      tests: [
        {
          input: '12000\n9500\n15300\n8000\n21000\n27500\n19000',
          output: 'Итого: 112300\nЛучший день: 6',
          example: true,
        },
        {
          input: '5000\n5000\n5000\n5000\n5000\n5000\n5000',
          output: 'Итого: 35000\nЛучший день: 1',
          example: false,
        },
        {
          input: '0\n0\n0\n0\n0\n0\n100',
          output: 'Итого: 100\nЛучший день: 7',
          example: false,
        },
        {
          input: '900\n300\n900\n100\n200\n300\n400',
          output: 'Итого: 3100\nЛучший день: 1',
          example: false,
        },
      ],
    },
    {
      id: '5.1-17',
      kind: 'code',
      prompt:
        '**Первый жаркий день**\\\nМетеостанция записала максимальную температуру за `n` дней подряд. Синоптик хочет узнать номер первого дня, когда стало жарче 30 градусов. Остальные дни после него можно не читать.\\\nНапишите программу, которая читает `n`, затем температуры по одной и выводит номер первого жаркого дня (дни нумеруются с 1). Если жарких дней не было, выведите `Жары не было`.\n\n**Дополнительная информация**\\\nИспользуйте `break`.\n\n**Формат ввода**\\\nПервая строка: `n` (от 1 до 30). Далее `n` строк с температурами (целые числа). Если жаркий день найден, оставшиеся строки ввода можно не читать.\n\n**Формат вывода**\\\nНомер дня или `Жары не было`.',
      tests: [
        {
          input: '5\n25\n29\n31\n35\n28',
          output: '3',
          example: true,
        },
        {
          input: '3\n20\n30\n30',
          output: 'Жары не было',
          example: false,
        },
        {
          input: '1\n33',
          output: '1',
          example: false,
        },
        {
          input: '4\n-5\n0\n30\n31',
          output: '4',
          example: false,
        },
      ],
    },
    {
      id: '5.1-18',
      kind: 'code',
      prompt:
        '**Банковский вклад**\\\nКлиент кладёт деньги в банк под `p` процентов годовых. Раз в год банк начисляет проценты на текущую сумму, причём копейки отбрасываются: начисление равно целой части от `сумма * p / 100`.\\\nНапишите программу, которая читает начальную сумму, процент и число лет и выводит сумму на счёте в конце каждого года.\n\n**Формат ввода**\\\nТри строки: начальная сумма, процент, число лет (целые положительные числа).\n\n**Формат вывода**\\\nПо строке на каждый год: `Год <номер>: <сумма>`.',
      tests: [
        {
          input: '100000\n10\n3',
          output: 'Год 1: 110000\nГод 2: 121000\nГод 3: 133100',
          example: true,
        },
        {
          input: '1000\n7\n5',
          output: 'Год 1: 1070\nГод 2: 1144\nГод 3: 1224\nГод 4: 1309\nГод 5: 1400',
          example: false,
        },
        {
          input: '999\n1\n2',
          output: 'Год 1: 1008\nГод 2: 1018',
          example: false,
        },
        {
          input: '50000\n16\n1',
          output: 'Год 1: 58000',
          example: false,
        },
      ],
    },
  ],
  '5.2': [
    {
      id: '5.2-1',
      kind: 'single',
      prompt: 'Как работает цикл `while`?',
      options: [
        {
          text: 'Повторяет команды заданное в `range()` количество раз',
          correct: false,
        },
        {
          text: 'Повторяет команды, пока условие верно',
          correct: true,
        },
        {
          text: 'Выполняет команды один раз, если условие верно',
          correct: false,
        },
        {
          text: 'Повторяет команды, пока условие ложно',
          correct: false,
        },
      ],
    },
    {
      id: '5.2-2',
      kind: 'single',
      prompt:
        "Сколько раз будет напечатан текст `Python awesome!`?\n\n```python\ncount = 10\nwhile count < 1:\n    print('Python awesome!')\n```",
      options: [
        {
          text: '0',
          correct: true,
        },
        {
          text: '1',
          correct: false,
        },
        {
          text: '10',
          correct: false,
        },
        {
          text: 'Бесконечно',
          correct: false,
        },
      ],
    },
    {
      id: '5.2-3',
      kind: 'single',
      prompt:
        "Сколько раз будет напечатан текст `Python awesome!`?\n\n```python\ncount = 1\nwhile count < 10:\n    print('Python awesome!')\n    count += 1\n```",
      options: [
        {
          text: '10',
          correct: false,
        },
        {
          text: '9',
          correct: true,
        },
        {
          text: '1',
          correct: false,
        },
        {
          text: 'Бесконечно',
          correct: false,
        },
      ],
    },
    {
      id: '5.2-4',
      kind: 'single',
      prompt:
        "Сколько раз будет напечатан текст `Python awesome!`?\n\n```python\ncount = 1\nwhile count < 10:\n    print('Python awesome!')\n```",
      options: [
        {
          text: '9',
          correct: false,
        },
        {
          text: '10',
          correct: false,
        },
        {
          text: '0',
          correct: false,
        },
        {
          text: 'Бесконечно',
          correct: true,
        },
      ],
    },
    {
      id: '5.2-5',
      kind: 'input',
      prompt:
        "Какое число нужно написать вместо многоточия, чтобы цикл выполнился ровно 7 раз?\n\n```python\ni = 5\nwhile i <= ...:\n    print('Python awesome!')\n    i += 1\n```",
      answer: '11',
    },
    {
      id: '5.2-6',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\ns = 0\nnum = int(input())\nwhile num != 0:\n    s += num\n    num = int(input())\nprint(s)\n```\n\n```pyin\n5\n3\n-2\n0\n7\n```',
      answer: '6',
    },
    {
      id: '5.2-7',
      kind: 'single',
      prompt: 'Какая запись равносильна `x += 3`?',
      options: [
        {
          text: '`x = 3`',
          correct: false,
        },
        {
          text: '`x = x + 3`',
          correct: true,
        },
        {
          text: '`x == x + 3`',
          correct: false,
        },
        {
          text: '`x = x * 3`',
          correct: false,
        },
      ],
    },
    {
      id: '5.2-8',
      kind: 'multi',
      prompt: 'Выберите верные утверждения.',
      options: [
        {
          text: 'Условие `while` проверяется перед каждым повторением',
          correct: true,
        },
        {
          text: 'Цикл `while` может не выполниться ни разу',
          correct: true,
        },
        {
          text: 'Любой цикл `for` можно переписать через `while`',
          correct: true,
        },
        {
          text: 'В `while` переменная из условия меняется сама, как в `for`',
          correct: false,
        },
        {
          text: 'Бесконечную программу в IDLE можно остановить сочетанием `Ctrl + C`',
          correct: true,
        },
      ],
    },
    {
      id: '5.2-9',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\ni = 7\na = 5\nwhile i < 11:\n    a += i\n    i += 2\nprint(a)\n```',
      answer: '21',
    },
    {
      id: '5.2-10',
      kind: 'single',
      prompt:
        'Зачем в программе «сумма чисел до нуля» строка `num = int(input())` стоит перед циклом?\n\n```python\ns = 0\nnum = int(input())\nwhile num != 0:\n    s += num\n    num = int(input())\nprint(s)\n```',
      options: [
        {
          text: 'Чтобы цикл выполнился ровно один раз',
          correct: false,
        },
        {
          text: 'Чтобы при первой проверке условия переменная `num` уже существовала',
          correct: true,
        },
        {
          text: 'Чтобы ноль не попал в сумму',
          correct: false,
        },
        {
          text: 'Без неё программа работает так же, это лишняя строка',
          correct: false,
        },
      ],
    },
    {
      id: '5.2-11',
      kind: 'multi',
      prompt: 'Какие из циклов будут выполняться бесконечно?',
      options: [
        {
          text: 'Вариант А\n\n```python\ni = 0\nwhile i < 10:\n    print(i)\n```',
          correct: true,
        },
        {
          text: "Вариант Б\n\n```python\nwhile 2 * 2 == 4:\n    print('🐝')\n```",
          correct: true,
        },
        {
          text: 'Вариант В\n\n```python\ni = 10\nwhile i > 0:\n    i += 1\n```',
          correct: true,
        },
        {
          text: 'Вариант Г\n\n```python\ni = 0\nwhile i < 10:\n    i += 1\n```',
          correct: false,
        },
        {
          text: 'Вариант Д\n\n```python\na = 10\nwhile a > 20:\n    print(a)\n```',
          correct: false,
        },
      ],
    },
    {
      id: '5.2-12',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nnum = 4\nwhile num < 10:\n    num += 2\nprint(num)\n```',
      options: [
        {
          text: '8',
          correct: false,
        },
        {
          text: '10',
          correct: true,
        },
        {
          text: '12',
          correct: false,
        },
        {
          text: '4',
          correct: false,
        },
      ],
    },
    {
      id: '5.2-13',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\nn = 100\ncount = 0\nwhile n > 1:\n    n //= 2\n    count += 1\nprint(count)\n```',
      answer: '6',
    },
    {
      id: '5.2-14',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\ni = 100\nwhile i > 0:\n    if i == 40:\n        break\n    i -= 20\nprint(i)\n```',
      options: [
        {
          text: '0',
          correct: false,
        },
        {
          text: '40',
          correct: true,
        },
        {
          text: '20',
          correct: false,
        },
        {
          text: '60',
          correct: false,
        },
      ],
    },
    {
      id: '5.2-15',
      kind: 'code',
      prompt:
        '**Копилка на велосипед**\\\nШкольник копит на велосипед и каждую неделю откладывает одну и ту же сумму. Сейчас в копилке пусто.\\\nНапишите программу, которая читает цену велосипеда и сумму, откладываемую в неделю, и выводит, через сколько недель хватит денег.\n\n**Формат ввода**\\\nДве строки: цена велосипеда, сумма в неделю (целые положительные числа).\n\n**Формат вывода**\\\nОдно число: количество недель.',
      tests: [
        {
          input: '15000\n700',
          output: '22',
          example: true,
        },
        {
          input: '1000\n1000',
          output: '1',
          example: false,
        },
        {
          input: '1000\n999',
          output: '2',
          example: false,
        },
        {
          input: '1\n500',
          output: '1',
          example: false,
        },
        {
          input: '30000\n1500',
          output: '20',
          example: false,
        },
      ],
    },
    {
      id: '5.2-16',
      kind: 'code',
      prompt:
        '**Касса самообслуживания**\\\nПокупатель пробивает товары на кассе самообслуживания. Цены поступают по одной, а когда товары закончились, касса получает `0`. Нужно вывести, сколько товаров пробито, общую сумму и цену самого дорогого товара.\\\nНапишите программу, которая читает цены до нуля и выводит итог.\n\n**Формат ввода**\\\nНесколько строк с ценами (целые положительные числа), последняя строка `0`. Гарантируется хотя бы один товар.\n\n**Формат вывода**\\\nТри строки: `Товаров: <число>`, `Сумма: <число>`, `Самый дорогой: <число>`.',
      tests: [
        {
          input: '89\n349\n120\n59\n0',
          output: 'Товаров: 4\nСумма: 617\nСамый дорогой: 349',
          example: true,
        },
        {
          input: '1500\n0',
          output: 'Товаров: 1\nСумма: 1500\nСамый дорогой: 1500',
          example: false,
        },
        {
          input: '10\n10\n10\n0',
          output: 'Товаров: 3\nСумма: 30\nСамый дорогой: 10',
          example: false,
        },
        {
          input: '5\n400\n399\n1\n2\n0',
          output: 'Товаров: 5\nСумма: 807\nСамый дорогой: 400',
          example: false,
        },
      ],
    },
    {
      id: '5.2-17',
      kind: 'code',
      prompt:
        '**Рост подписчиков**\\\nБлогер замечает, что число подписчиков каждый месяц растёт на `p` процентов от текущего числа (дробная часть прироста отбрасывается). Он хочет узнать, через сколько месяцев подписчиков станет не меньше цели.\\\nНапишите программу, которая читает текущее число подписчиков, процент роста и цель и выводит число месяцев.\n\n**Формат ввода**\\\nТри строки: подписчиков сейчас, процент роста, цель (целые положительные числа; гарантируется, что прирост каждый месяц хотя бы 1 подписчик).\n\n**Формат вывода**\\\nОдно число: сколько месяцев понадобится (0, если цель уже достигнута).',
      tests: [
        {
          input: '1000\n10\n2000',
          output: '8',
          example: true,
        },
        {
          input: '5000\n20\n5000',
          output: '0',
          example: false,
        },
        {
          input: '100\n50\n1000',
          output: '6',
          example: false,
        },
        {
          input: '1000\n1\n1100',
          output: '10',
          example: false,
        },
      ],
    },
    {
      id: '5.2-18',
      kind: 'code',
      prompt:
        '**Квадратная плитка**\\\nПол комнаты имеет форму прямоугольника `a` на `b` сантиметров. Его нужно выложить одинаковыми квадратными плитками без обрезки, причём плитки должны быть как можно крупнее. Сторона такой плитки равна наибольшему общему делителю `a` и `b`.\\\nНайдите его алгоритмом Евклида: пока числа не равны, из большего вычитаем меньшее. Когда числа сравняются, это и есть ответ.\\\nНапишите программу, которая читает `a` и `b` и выводит сторону плитки и число плиток.\n\n**Формат ввода**\\\nДве строки: `a` и `b` (целые положительные числа до 10000).\n\n**Формат вывода**\\\nДве строки: `Сторона: <число>` и `Плиток: <число>`.',
      tests: [
        {
          input: '360\n240',
          output: 'Сторона: 120\nПлиток: 6',
          example: true,
        },
        {
          input: '300\n300',
          output: 'Сторона: 300\nПлиток: 1',
          example: false,
        },
        {
          input: '17\n5',
          output: 'Сторона: 1\nПлиток: 85',
          example: false,
        },
        {
          input: '1000\n250',
          output: 'Сторона: 250\nПлиток: 4',
          example: false,
        },
        {
          input: '9999\n3',
          output: 'Сторона: 3\nПлиток: 3333',
          example: false,
        },
      ],
    },
  ],
  '5.3': [
    {
      id: '5.3-1',
      kind: 'input',
      prompt:
        'Сколько строк выведет приведённый ниже код?\n\n```python\nfor i in range(3):\n    for j in range(4):\n        print("i =", i, "j =", j)\n```',
      answer: '12',
    },
    {
      id: '5.3-2',
      kind: 'single',
      prompt:
        'Какая строка будет выведена пятой?\n\n```python\nfor i in range(3):\n    for j in range(4):\n        print("i =", i, "j =", j)\n```',
      options: [
        {
          text: 'i = 0 j = 4',
          correct: false,
        },
        {
          text: 'i = 1 j = 0',
          correct: true,
        },
        {
          text: 'i = 1 j = 1',
          correct: false,
        },
        {
          text: 'i = 2 j = 0',
          correct: false,
        },
      ],
    },
    {
      id: '5.3-3',
      kind: 'single',
      prompt: 'Какая переменная меняется быстрее во вложенных циклах?',
      options: [
        {
          text: 'Переменная внешнего цикла',
          correct: false,
        },
        {
          text: 'Переменная самого внутреннего цикла',
          correct: true,
        },
        {
          text: 'Обе меняются одинаково',
          correct: false,
        },
        {
          text: 'Зависит от названий переменных',
          correct: false,
        },
      ],
    },
    {
      id: '5.3-4',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\ntotal = 0\nfor i in range(1, 4):\n    for j in range(3, 5):\n        total += i + j\nprint(total)\n```',
      answer: '33',
    },
    {
      id: '5.3-5',
      kind: 'single',
      prompt: 'Что делает `break`, написанный во внутреннем из двух вложенных циклов?',
      options: [
        {
          text: 'Прерывает оба цикла',
          correct: false,
        },
        {
          text: 'Прерывает только внутренний цикл, внешний продолжает работу',
          correct: true,
        },
        {
          text: 'Прерывает только внешний цикл',
          correct: false,
        },
        {
          text: 'Пропускает одну итерацию внешнего цикла',
          correct: false,
        },
      ],
    },
    {
      id: '5.3-6',
      kind: 'multi',
      prompt: 'Выберите верные утверждения.',
      options: [
        {
          text: 'Полный проход внутреннего цикла это одна итерация внешнего',
          correct: true,
        },
        {
          text: 'У вложенных циклов должны быть разные переменные',
          correct: true,
        },
        {
          text: '`continue` во внутреннем цикле переходит к следующей итерации внешнего цикла',
          correct: false,
        },
        {
          text: '`break` во внутреннем цикле останавливает и внешний цикл',
          correct: false,
        },
        {
          text: 'Внутри цикла `for` можно написать цикл `while`',
          correct: true,
        },
      ],
    },
    {
      id: '5.3-7',
      kind: 'input',
      prompt:
        'Сколько строк выведет приведённый ниже код?\n\n```python\nfor i in range(10):\n    for j in range(10):\n        for k in range(10):\n            for m in range(10):\n                print(i, j, k, m)\n```',
      answer: '10000',
    },
    {
      id: '5.3-8',
      kind: 'input',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\ncounter = 0\nfor i in range(99, 102):\n    temp = i\n    while temp > 0:\n        counter += 1\n        temp //= 10\nprint(counter)\n```',
      answer: '8',
    },
    {
      id: '5.3-9',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\ncount = 0\nfor i in range(4):\n    for j in range(20):\n        count += 1\n        if j > 2:\n            break\nprint(count)\n```',
      options: [
        {
          text: '80',
          correct: false,
        },
        {
          text: '16',
          correct: true,
        },
        {
          text: '12',
          correct: false,
        },
        {
          text: '4',
          correct: false,
        },
      ],
    },
    {
      id: '5.3-10',
      kind: 'single',
      prompt:
        'Что покажет приведённый ниже код?\n\n```python\ncount = 0\nfor i in range(3):\n    for j in range(5):\n        if j == 2:\n            continue\n        count += 1\nprint(count)\n```',
      options: [
        {
          text: '15',
          correct: false,
        },
        {
          text: '12',
          correct: true,
        },
        {
          text: '6',
          correct: false,
        },
        {
          text: '3',
          correct: false,
        },
      ],
    },
    {
      id: '5.3-11',
      kind: 'multi',
      prompt:
        'Какие строки выведет приведённый ниже код?\n\n```python\nfor i in range(1, 3):\n    for j in range(i, 3):\n        print(i, j)\n```',
      options: [
        {
          text: '1 1',
          correct: true,
        },
        {
          text: '1 2',
          correct: true,
        },
        {
          text: '2 2',
          correct: true,
        },
        {
          text: '2 1',
          correct: false,
        },
        {
          text: '2 3',
          correct: false,
        },
        {
          text: '1 3',
          correct: false,
        },
      ],
    },
    {
      id: '5.3-12',
      kind: 'single',
      prompt:
        'Какая строка будет выведена последней?\n\n```python\nfor i in range(2):\n    for j in range(3):\n        print(i, j)\n```',
      options: [
        {
          text: '2 3',
          correct: false,
        },
        {
          text: '1 2',
          correct: true,
        },
        {
          text: '1 3',
          correct: false,
        },
        {
          text: '2 2',
          correct: false,
        },
      ],
    },
    {
      id: '5.3-13',
      kind: 'code',
      prompt:
        '**Запись к врачу**\\\nВрач принимает с `a` часов до `b` часов (последний приём начинается в `b - 1` час с чем-то), каждый приём длится 20 минут: в `:00`, `:20` и `:40` каждого часа.\\\nНапишите программу, которая читает `a` и `b` и выводит все времена начала приёма, каждое на своей строке, в формате `ч:мм` (минуты всегда двумя цифрами: `9:00`, `9:20`, `9:40`).\n\n**Формат ввода**\\\nДве строки: `a` и `b` (целые, `0 <= a < b <= 24`).\n\n**Формат вывода**\\\nСписок времён по одному в строке.',
      tests: [
        {
          input: '9\n11',
          output: '9:00\n9:20\n9:40\n10:00\n10:20\n10:40',
          example: true,
        },
        {
          input: '14\n15',
          output: '14:00\n14:20\n14:40',
          example: false,
        },
        {
          input: '22\n24',
          output: '22:00\n22:20\n22:40\n23:00\n23:20\n23:40',
          example: false,
        },
      ],
    },
    {
      id: '5.3-14',
      kind: 'code',
      prompt:
        '**Карандаши и ручки**\\\nВ канцелярском магазине карандаш стоит 7 рублей, а ручка 12 рублей. У школьника ровно `s` рублей, и он хочет потратить их полностью, купив хотя бы по одной штуке каждого вида.\\\nНапишите программу, которая перебирает все варианты и выводит каждую подходящую покупку, а затем число вариантов. Варианты выводите по возрастанию числа карандашей.\n\n**Формат ввода**\\\nОдна строка: `s` (целое, от 1 до 500).\n\n**Формат вывода**\\\nДля каждого варианта строка `Карандашей: <x>, ручек: <y>`, затем строка `Вариантов: <число>`.',
      tests: [
        {
          input: '100',
          output: 'Карандашей: 4, ручек: 6\nВариантов: 1',
          example: true,
        },
        {
          input: '19',
          output: 'Карандашей: 1, ручек: 1\nВариантов: 1',
          example: false,
        },
        {
          input: '20',
          output: 'Вариантов: 0',
          example: false,
        },
        {
          input: '250',
          output:
            'Карандашей: 10, ручек: 15\nКарандашей: 22, ручек: 8\nКарандашей: 34, ручек: 1\nВариантов: 3',
          example: false,
        },
        {
          input: '7',
          output: 'Вариантов: 0',
          example: false,
        },
      ],
    },
    {
      id: '5.3-15',
      kind: 'code',
      prompt:
        '**Кодовый замок**\\\nКодовый замок на чемодане открывается трёхзначной комбинацией: каждое из трёх колёсиков показывает цифру от 0 до 9. Владелец забыл код, но помнит, что сумма цифр равна `k`, а все три цифры разные.\\\nНапишите программу, которая считает, сколько комбинаций придётся перепробовать, и выводит первую из них в порядке возрастания (первое колёсико перебирается медленнее всех, как в примере с вложенными циклами из параграфа).\n\n**Формат ввода**\\\nОдна строка: `k` (целое, от 0 до 27).\n\n**Формат вывода**\\\nДве строки: `Комбинаций: <число>` и `Первая: <три цифры подряд>`. Если комбинаций нет, выведите одну строку `Комбинаций: 0`.',
      tests: [
        {
          input: '6',
          output: 'Комбинаций: 18\nПервая: 015',
          example: true,
        },
        {
          input: '0',
          output: 'Комбинаций: 0',
          example: false,
        },
        {
          input: '3',
          output: 'Комбинаций: 6\nПервая: 012',
          example: false,
        },
        {
          input: '24',
          output: 'Комбинаций: 6\nПервая: 789',
          example: false,
        },
        {
          input: '27',
          output: 'Комбинаций: 0',
          example: false,
        },
        {
          input: '13',
          output: 'Комбинаций: 60\nПервая: 049',
          example: false,
        },
      ],
    },
  ],
  '6.1': [
    {
      id: '6.1-1',
      kind: 'multi',
      prompt: 'Какие утверждения о строках верны? Выберите все верные ответы.',
      options: [
        {
          text: 'Строка это упорядоченная коллекция символов, и у каждого символа есть индекс',
          correct: true,
        },
        {
          text: 'Индексация начинается с нуля: первый символ имеет индекс 0',
          correct: true,
        },
        {
          text: 'Обращение по несуществующему индексу вернёт пустую строку `""`',
          correct: false,
        },
        {
          text: 'Если границы среза выходят за пределы строки, возникнет ошибка `IndexError`',
          correct: false,
        },
        {
          text: 'Изменить символ на месте нельзя: `text[0] = "п"` вызовет ошибку `TypeError`',
          correct: true,
        },
        {
          text: 'В срезе `text[начало:конец]` включаются обе границы',
          correct: false,
        },
      ],
    },
    {
      id: '6.1-2',
      kind: 'multi',
      prompt:
        'Строка `text` не пустая. Какими выражениями можно получить её последний символ? Выберите все верные ответы.',
      options: [
        {
          text: '`text[-1]`',
          correct: true,
        },
        {
          text: '`text[len(text)]`',
          correct: false,
        },
        {
          text: '`text[len(text) - 1]`',
          correct: true,
        },
        {
          text: '`text[-0]`',
          correct: false,
        },
        {
          text: '`text[:-1]`',
          correct: false,
        },
        {
          text: '`text[-1:]`',
          correct: true,
        },
      ],
    },
    {
      id: '6.1-3',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\nword = "кабан"\ncount = 0\nfor i in range(len(word)):\n    if word[i] == word[-1 - i]:\n        count = count + 1\nprint(count)\n```',
      answer: '3',
    },
    {
      id: '6.1-4',
      kind: 'single',
      prompt: 'Что верно про запись `text = "привет"`?',
      options: [
        {
          text: '`text` это объект, а `"привет"` его значение',
          correct: false,
        },
        {
          text: '`text` и `"привет"` это два разных объекта с одинаковым содержимым',
          correct: false,
        },
        {
          text: '`text` это тип данных `str`, а `"привет"` переменная этого типа',
          correct: false,
        },
        {
          text: '`"привет"` это объект-строка, а `text` имя, которое на него ссылается',
          correct: true,
        },
      ],
    },
    {
      id: '6.1-5',
      kind: 'multi',
      prompt:
        'Какие записи вызывают метод `upper()` и получают строку в верхнем регистре? Выберите все верные ответы.',
      options: [
        {
          text: '`text.upper()`',
          correct: true,
        },
        {
          text: '`upper(text)`',
          correct: false,
        },
        {
          text: '`"мир".upper()`',
          correct: true,
        },
        {
          text: '`text.upper`',
          correct: false,
        },
        {
          text: '`input().upper()`',
          correct: true,
        },
        {
          text: '`upper.text()`',
          correct: false,
        },
      ],
    },
    {
      id: '6.1-6',
      kind: 'multi',
      prompt: 'Какие утверждения о методах верны? Выберите все верные ответы.',
      options: [
        {
          text: 'Методы с одним и тем же именем могут быть у разных типов: например, `count()` есть и у строк, и у списков',
          correct: true,
        },
        {
          text: 'У каждого метода ровно один тип, у которого его можно вызвать',
          correct: false,
        },
        {
          text: 'Метод может не изменять исходный объект, а возвращать новый',
          correct: true,
        },
        {
          text: 'Метод, который изменяет сам объект, обычно возвращает `None`',
          correct: true,
        },
        {
          text: 'У строк есть методы, которые изменяют саму строку, например `replace()`',
          correct: false,
        },
        {
          text: 'Результат метода, который изменяет объект, нужно сохранить в переменную, иначе изменения пропадут',
          correct: false,
        },
        {
          text: 'Если вызвать `text.upper()` и никуда не сохранить результат, строка `text` не изменится',
          correct: true,
        },
      ],
    },
    {
      id: '6.1-7',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ntext = "banana"\nprint(text.find("an"), text.find("x"))\n```',
      options: [
        {
          text: '`1 0`',
          correct: false,
        },
        {
          text: '`1 -1`',
          correct: true,
        },
        {
          text: '`2 -1`',
          correct: false,
        },
        {
          text: 'ошибку `ValueError`',
          correct: false,
        },
      ],
    },
    {
      id: '6.1-8',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\ndigits = "0123456789"\nprint(digits[-2] + digits[::3] + digits[7:20])\n```',
      answer: '80369789',
    },
    {
      id: '6.1-9',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nword = "abc"\nresult = ""\nfor letter in word:\n    result = letter + result\nprint(result)\n```',
      options: [
        {
          text: '`abc`',
          correct: false,
        },
        {
          text: '`abcabc`',
          correct: false,
        },
        {
          text: 'пустая строка',
          correct: false,
        },
        {
          text: '`cba`',
          correct: true,
        },
      ],
    },
    {
      id: '6.1-10',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\ntext = "abcdef"\nresult = ""\nfor i in range(len(text)):\n    if i % 2 == 1:\n        result = result + text[i]\nprint(result)\n```',
      answer: 'bdf',
    },
    {
      id: '6.1-11',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\ntext = " Hi "\ntext.strip()\ntext.lower()\nprint(len(text))\n```',
      answer: '4',
    },
    {
      id: '6.1-12',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ntext = " aAaAa "\nprint(text.strip().lower().count("aa"))\n```',
      options: [
        {
          text: '`2`',
          correct: true,
        },
        {
          text: '`4`',
          correct: false,
        },
        {
          text: '`0`',
          correct: false,
        },
        {
          text: '`1`',
          correct: false,
        },
      ],
    },
    {
      id: '6.1-13',
      kind: 'multi',
      prompt: 'Какие выражения равны `True`? Выберите все верные ответы.',
      options: [
        {
          text: '`"ab" in "cab"`',
          correct: true,
        },
        {
          text: '`"ba" in "cab"`',
          correct: false,
        },
        {
          text: '`"x" not in "cab"`',
          correct: true,
        },
        {
          text: '`"xyHixy".strip("yx") == "Hi"`',
          correct: true,
        },
        {
          text: '`len("a  b c".split(" ")) == 3`',
          correct: false,
        },
        {
          text: '`"-".join("abc") == "a-b-c"`',
          correct: true,
        },
        {
          text: '`"".join(sorted("cab")) == "abc"`',
          correct: true,
        },
        {
          text: '`sorted("cab") == "abc"`',
          correct: false,
        },
        {
          text: '`"мама мыла раму".replace("ма", "па") == "пама мыла раму"`',
          correct: false,
        },
      ],
    },
    {
      id: '6.1-14',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\ntext = "Hello, world!"\nprint(text.count("o") + text.index("w"))\n```',
      answer: '9',
    },
    {
      id: '6.1-15',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nwords = "a-b-c".split("-")\nprint(len(words), "+".join(words))\n```',
      options: [
        {
          text: '`5 a+-+b+-+c`',
          correct: false,
        },
        {
          text: '`3 a+b+c`',
          correct: true,
        },
        {
          text: '`3 a-b-c`',
          correct: false,
        },
        {
          text: '`1 a-b-c`',
          correct: false,
        },
      ],
    },
    {
      id: '6.1-16',
      kind: 'code',
      prompt:
        '**Инициалы для документа**\\\nВ отделе кадров ФИО сотрудников вносят как придётся: кто-то с Caps Lock, кто-то строчными буквами. Для подписи под приказом нужна аккуратная запись «Фамилия И. О.»: фамилия начинается с заглавной буквы, остальные её буквы строчные, а после неё через пробел идут инициалы имени и отчества (заглавная буква и точка).\\\nНапишите программу, которая читает фамилию, имя и отчество и выводит подпись.\n\n**Дополнительная информация**\\\nДля решения следует использовать индексацию, срезы, методы `upper()` и `lower()`.\n\n**Формат ввода**\\\nТри строки: фамилия, имя, отчество. Каждая строка состоит из одного слова без пробелов, буквы в любом регистре.\n\n**Формат вывода**\\\nОдна строка вида `Фамилия И. О.`',
      tests: [
        {
          input: 'иВАНОВ\nпётр\nСЕРГЕЕВИЧ',
          output: 'Иванов П. С.',
          example: true,
        },
        {
          input: 'Смирнова\nАнна\nОлеговна',
          output: 'Смирнова А. О.',
          example: false,
        },
        {
          input: 'ЛИ\nян\nюрьевич',
          output: 'Ли Я. Ю.',
          example: false,
        },
        {
          input: 'ё\nэРИК\nИВАНОВИЧ',
          output: 'Ё Э. И.',
          example: false,
        },
      ],
    },
    {
      id: '6.1-17',
      kind: 'code',
      prompt:
        '**Номер карты на чеке**\\\nНа кассовом чеке нельзя печатать номер банковской карты целиком: видны только последние 4 цифры, а остальные 12 заменяются звёздочками. Номер карты кассир может ввести с пробелами между группами цифр, без пробелов или со случайными пробелами по краям.\\\nНапишите программу, которая читает номер карты и выводит его в виде для чека.\n\n**Дополнительная информация**\\\nДля решения следует использовать метод `replace()` и срезы.\n\n**Формат ввода**\\\nОдна строка: 16 цифр, между которыми и по краям могут стоять пробелы.\n\n**Формат вывода**\\\nОдна строка: `**** **** **** ` и последние 4 цифры карты.',
      tests: [
        {
          input: '4276 1234 5678 9012',
          output: '**** **** **** 9012',
          example: true,
        },
        {
          input: '5469380041237700',
          output: '**** **** **** 7700',
          example: false,
        },
        {
          input: '  2200 7001 2345 0001  ',
          output: '**** **** **** 0001',
          example: false,
        },
        {
          input: '4 2 7 6 3 8 0 0 1 1 2 2 3 4 5 6',
          output: '**** **** **** 3456',
          example: false,
        },
      ],
    },
    {
      id: '6.1-18',
      kind: 'code',
      prompt:
        '**Скрытая почта**\\\nВ личном кабинете сайт показывает адрес электронной почты не целиком, чтобы его не подсмотрели из-за плеча. От логина (части до символа `@`) видны только первый и последний символы, а каждый символ между ними заменён звёздочкой `*`. Если в логине меньше трёх символов, он показывается целиком. Часть после `@` (домен) показывается полностью. Адреса не различают регистр, поэтому весь адрес выводится строчными буквами. При вводе по краям адреса часто появляются лишние пробелы.\\\nНапишите программу, которая читает адрес и выводит его в скрытом виде.\n\n**Дополнительная информация**\\\nДля решения следует использовать методы `strip()`, `lower()`, `find()` (или `index()`), функцию `len()`, срезы и отрицательную индексацию.\n\n**Формат ввода**\\\nОдна строка: адрес почты, в котором ровно один символ `@`, а логин и домен не пустые. По краям могут быть пробелы, внутри адреса пробелов нет.\n\n**Формат вывода**\\\nОдна строка: адрес в скрытом виде.',
      tests: [
        {
          input: '  Ivan.Petrov@Mail.RU ',
          output: 'i*********v@mail.ru',
          example: true,
        },
        {
          input: 'anna_2010@yandex.ru',
          output: 'a*******0@yandex.ru',
          example: false,
        },
        {
          input: 'Bob@Gmail.COM',
          output: 'b*b@gmail.com',
          example: false,
        },
        {
          input: 'Li@Mail.ru',
          output: 'li@mail.ru',
          example: false,
        },
        {
          input: 'X@SCHOOL.EDU.RU',
          output: 'x@school.edu.ru',
          example: false,
        },
      ],
    },
    {
      id: '6.1-19',
      kind: 'code',
      prompt:
        '**Счастливый билет**\\\nНомер автобусного билета состоит из шести цифр (может начинаться с нулей). Счастливым билет считают по-разному:\n- по-московски: сумма первых трёх цифр равна сумме последних трёх;\n- по-питерски: сумма цифр, стоящих на чётных позициях, равна сумме цифр на нечётных позициях. Позиции отсчитываются с нуля, как индексы в строке.\n\nНапишите программу, которая читает номер билета и сообщает, счастливый ли он по каждому из способов.\n\n**Дополнительная информация**\\\nДля решения следует использовать срезы, функцию `int()` и цикл по индексам.\n\n**Формат ввода**\\\nОдна строка: ровно 6 цифр.\n\n**Формат вывода**\\\nДве строки: `По-московски: да` или `По-московски: нет`, затем `По-питерски: да` или `По-питерски: нет`.',
      tests: [
        {
          input: '385916',
          output: 'По-московски: да\nПо-питерски: нет',
          example: true,
        },
        {
          input: '112233',
          output: 'По-московски: нет\nПо-питерски: да',
          example: false,
        },
        {
          input: '123321',
          output: 'По-московски: да\nПо-питерски: да',
          example: false,
        },
        {
          input: '000000',
          output: 'По-московски: да\nПо-питерски: да',
          example: false,
        },
        {
          input: '100002',
          output: 'По-московски: нет\nПо-питерски: нет',
          example: false,
        },
        {
          input: '121212',
          output: 'По-московски: нет\nПо-питерски: нет',
          example: false,
        },
      ],
    },
    {
      id: '6.1-20',
      kind: 'code',
      prompt:
        '**Проверка пароля**\\\nСайт банка принимает пароль, только если он одновременно:\n1. содержит не меньше 8 символов;\n2. содержит хотя бы одну цифру;\n3. содержит хотя бы одну заглавную букву;\n4. содержит хотя бы одну строчную букву.\n\nНапишите программу, которая проверяет пароль и сообщает обо всех нарушенных правилах.\n\n**Дополнительная информация**\\\nПодсказка: символ является заглавной буквой, если он меняется при переводе в нижний регистр, и строчной буквой, если он меняется при переводе в верхний регистр. Цифры и знаки препинания от смены регистра не меняются.\\\nДля решения следует использовать функцию `len()`, цикл по значениям, оператор `in`, методы `upper()` и `lower()`.\n\n**Формат ввода**\\\nОдна строка: пароль (без пробелов, может содержать латинские и русские буквы, цифры и знаки).\n\n**Формат вывода**\\\nЕсли все правила выполнены, одна строка `Пароль надёжный`. Иначе для каждого нарушенного правила по строке в таком порядке:\n- `Меньше 8 символов`\n- `Нет цифры`\n- `Нет заглавной буквы`\n- `Нет строчной буквы`',
      tests: [
        {
          input: 'qwerty',
          output: 'Меньше 8 символов\nНет цифры\nНет заглавной буквы',
          example: true,
        },
        {
          input: 'Summer2026!',
          output: 'Пароль надёжный',
          example: false,
        },
        {
          input: '12345678',
          output: 'Нет заглавной буквы\nНет строчной буквы',
          example: false,
        },
        {
          input: 'ПриветМир7',
          output: 'Пароль надёжный',
          example: false,
        },
        {
          input: 'A1b',
          output: 'Меньше 8 символов',
          example: false,
        },
        {
          input: '!!!???##',
          output: 'Нет цифры\nНет заглавной буквы\nНет строчной буквы',
          example: false,
        },
      ],
    },
    {
      id: '6.1-21',
      kind: 'code',
      prompt:
        '**Хэштег для поста**\\\nВедущий блога пишет тему поста обычной фразой, а программа должна превратить её в хэштег: в начале символ `#`, пробелы убираются, каждое слово начинается с заглавной буквы, остальные буквы слова строчные. Между словами во фразе может быть несколько пробелов, пробелы бывают и по краям.\\\nНапишите программу, которая читает фразу и выводит хэштег.\n\n**Дополнительная информация**\\\nДля решения следует использовать методы `split()`, `upper()`, `lower()`, `join()` и срезы.\n\n**Формат ввода**\\\nОдна строка: фраза из букв, цифр и пробелов, в ней хотя бы одно слово.\n\n**Формат вывода**\\\nОдна строка: хэштег.',
      tests: [
        {
          input: '  летний   ОТДЫХ на море',
          output: '#ЛетнийОтдыхНаМоре',
          example: true,
        },
        {
          input: 'python',
          output: '#Python',
          example: false,
        },
        {
          input: 'ЕГЭ 2026 по информатике',
          output: '#Егэ2026ПоИнформатике',
          example: false,
        },
        {
          input: '   я   и   ты   ',
          output: '#ЯИТы',
          example: false,
        },
        {
          input: 'new YEAR party',
          output: '#NewYearParty',
          example: false,
        },
      ],
    },
    {
      id: '6.1-22',
      kind: 'code',
      prompt:
        '**Палиндром**\\\nПалиндромом называют фразу, которая одинаково читается слева направо и справа налево, если не обращать внимания на пробелы и регистр букв. Например, «А роза упала на лапу Азора».\\\nНапишите программу, которая читает фразу и сообщает, палиндром ли она.\n\n**Дополнительная информация**\\\nДля решения следует использовать методы `lower()`, `replace()` и срезы.\n\n**Формат ввода**\\\nОдна строка: фраза из букв и пробелов, в ней хотя бы одна буква.\n\n**Формат вывода**\\\n`Палиндром`, если фраза палиндром, иначе `Не палиндром`.',
      tests: [
        {
          input: 'А роза упала на лапу Азора',
          output: 'Палиндром',
          example: true,
        },
        {
          input: 'Кабак',
          output: 'Палиндром',
          example: false,
        },
        {
          input: 'Python',
          output: 'Не палиндром',
          example: false,
        },
        {
          input: '  Я иду с мечем судия ',
          output: 'Палиндром',
          example: false,
        },
        {
          input: 'аб',
          output: 'Не палиндром',
          example: false,
        },
      ],
    },
    {
      id: '6.1-23',
      kind: 'code',
      prompt:
        '**Состав цепочки ДНК**\\\nЦепочку ДНК записывают буквами A, C, G и T (по названиям нуклеотидов). Лаборант вводит цепочку как придётся: заглавными или строчными буквами, а иногда ошибается и вводит постороннюю букву.\\\nНапишите программу, которая читает цепочку и выводит, сколько в ней каждого нуклеотида. Если в цепочке есть хоть одна буква, кроме A, C, G и T (в любом регистре), нужно вывести только сообщение об ошибке.\n\n**Дополнительная информация**\\\nДля решения следует использовать методы `upper()` и `count()`, цикл по значениям и оператор `not in`.\n\n**Формат ввода**\\\nОдна строка: цепочка из латинских букв без пробелов, хотя бы одна буква.\n\n**Формат вывода**\\\nЧетыре строки в таком порядке: `A: <количество>`, `C: <количество>`, `G: <количество>`, `T: <количество>`. Если цепочка содержит постороннюю букву, одна строка `Ошибка в цепочке`.',
      tests: [
        {
          input: 'aaaccg',
          output: 'A: 3\nC: 2\nG: 1\nT: 0',
          example: true,
        },
        {
          input: 'AGCTTAGC',
          output: 'A: 2\nC: 2\nG: 2\nT: 2',
          example: false,
        },
        {
          input: 'GGGG',
          output: 'A: 0\nC: 0\nG: 4\nT: 0',
          example: false,
        },
        {
          input: 'ACGU',
          output: 'Ошибка в цепочке',
          example: false,
        },
        {
          input: 'acgtx',
          output: 'Ошибка в цепочке',
          example: false,
        },
      ],
    },
  ],
  '6.2': [
    {
      id: '6.2-1',
      kind: 'multi',
      prompt: 'Какие утверждения о списках верны? Выберите все верные ответы.',
      options: [
        {
          text: 'Список изменяемый: элементы можно заменять, добавлять и удалять',
          correct: true,
        },
        {
          text: 'Все элементы списка должны быть одного типа',
          correct: false,
        },
        {
          text: 'Элементом списка может быть другой список',
          correct: true,
        },
        {
          text: 'Индексы, отрицательные индексы и срезы работают так же, как у строк',
          correct: true,
        },
        {
          text: 'Пустой список можно создать только записью `[]`',
          correct: false,
        },
        {
          text: 'Список, как и строку, нельзя изменить на месте',
          correct: false,
        },
      ],
    },
    {
      id: '6.2-2',
      kind: 'multi',
      prompt:
        'Какие из перечисленных инструментов работы со списками являются методами, а не функциями? Выберите все верные ответы.',
      options: [
        {
          text: '`append()`',
          correct: true,
        },
        {
          text: '`len()`',
          correct: false,
        },
        {
          text: '`sort()`',
          correct: true,
        },
        {
          text: '`sorted()`',
          correct: false,
        },
        {
          text: '`pop()`',
          correct: true,
        },
        {
          text: '`max()`',
          correct: false,
        },
      ],
    },
    {
      id: '6.2-3',
      kind: 'single',
      prompt: 'Что делает списочное выражение `[выражение for элемент in коллекция]`?',
      options: [
        {
          text: 'Проверяет, есть ли выражение среди элементов коллекции',
          correct: false,
        },
        {
          text: 'Для каждого элемента коллекции вычисляет выражение и собирает из результатов новый список',
          correct: true,
        },
        {
          text: 'Меняет исходную коллекцию на месте',
          correct: false,
        },
        {
          text: 'Сортирует коллекцию по значению выражения',
          correct: false,
        },
      ],
    },
    {
      id: '6.2-4',
      kind: 'multi',
      prompt: 'Какие утверждения о методах списков верны? Выберите все верные ответы.',
      options: [
        {
          text: '`pop()` без аргумента удаляет последний элемент и возвращает его',
          correct: true,
        },
        {
          text: '`remove(x)` удаляет все элементы со значением `x`',
          correct: false,
        },
        {
          text: '`index(x)` вызывает ошибку `ValueError`, если элемента `x` в списке нет',
          correct: true,
        },
        {
          text: '`copy()` возвращает новый список с теми же элементами',
          correct: true,
        },
        {
          text: '`count(x)` возвращает индекс элемента `x`',
          correct: false,
        },
        {
          text: '`sort()` возвращает новый отсортированный список, а исходный не меняет',
          correct: false,
        },
      ],
    },
    {
      id: '6.2-5',
      kind: 'single',
      prompt: 'Что выведет программа?\n\n```python\nprint(list("abc") + list(range(3)))\n```',
      options: [
        {
          text: "`['abc', 0, 1, 2]`",
          correct: false,
        },
        {
          text: "`['a', 'b', 'c', 0, 1, 2, 3]`",
          correct: false,
        },
        {
          text: "`['a', 'b', 'c', 0, 1, 2]`",
          correct: true,
        },
        {
          text: "`['abc', 0, 1, 2, 3]`",
          correct: false,
        },
      ],
    },
    {
      id: '6.2-6',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nnums = [1, 2, 3]\nfor x in nums:\n    x = x * 10\nfor i in range(len(nums)):\n    nums[i] = nums[i] + 1\nprint(nums)\n```',
      options: [
        {
          text: '`[11, 21, 31]`',
          correct: false,
        },
        {
          text: '`[2, 3, 4]`',
          correct: true,
        },
        {
          text: '`[1, 2, 3]`',
          correct: false,
        },
        {
          text: 'ошибку: элементы списка в цикле менять нельзя',
          correct: false,
        },
      ],
    },
    {
      id: '6.2-7',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\nitems = []\nitems.append(5)\nitems.append([1, 2])\nprint(len(items))\n```',
      answer: '2',
    },
    {
      id: '6.2-8',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nnumbers = [1, 2, 3, 4, 5, 6]\ndel numbers[-1]\ndel numbers[::2]\nprint(numbers)\n```',
      options: [
        {
          text: '`[2, 4]`',
          correct: true,
        },
        {
          text: '`[2, 4, 6]`',
          correct: false,
        },
        {
          text: '`[1, 3, 5]`',
          correct: false,
        },
        {
          text: '`[1, 3]`',
          correct: false,
        },
      ],
    },
    {
      id: '6.2-9',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nevens = [x for x in range(10) if x % 2 == 0]\nprint(evens)\n```',
      options: [
        {
          text: '`[1, 3, 5, 7, 9]`',
          correct: false,
        },
        {
          text: '`[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]`',
          correct: false,
        },
        {
          text: '`[2, 4, 6, 8, 10]`',
          correct: false,
        },
        {
          text: '`[0, 2, 4, 6, 8]`',
          correct: true,
        },
      ],
    },
    {
      id: '6.2-10',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nprint([x * y for x in [1, 2] for y in [10, 20]])\n```',
      options: [
        {
          text: '`[10, 40]`',
          correct: false,
        },
        {
          text: '`[10, 20, 20, 40]`',
          correct: true,
        },
        {
          text: '`[10, 20, 30, 40]`',
          correct: false,
        },
        {
          text: '`[[10, 20], [20, 40]]`',
          correct: false,
        },
      ],
    },
    {
      id: '6.2-11',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\nnumbers = [int(x) for x in input().split()]\nprint(numbers[1:-1])\n```\n\n```pyin\n3 10 7 4\n```',
      answer: '[10, 7]',
    },
    {
      id: '6.2-12',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\nmarks = [5, 1, 5, 3, 5]\nmarks.remove(5)\nlast = marks.pop()\nprint(last, marks.count(5), marks.index(5))\n```',
      answer: '5 1 1',
    },
    {
      id: '6.2-13',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nnums = [4, -2, 7]\nprint(all([x > 0 for x in nums]), any([x > 5 for x in nums]))\n```',
      options: [
        {
          text: '`True True`',
          correct: false,
        },
        {
          text: '`False True`',
          correct: true,
        },
        {
          text: '`False False`',
          correct: false,
        },
        {
          text: '`True False`',
          correct: false,
        },
      ],
    },
    {
      id: '6.2-14',
      kind: 'multi',
      prompt: 'Какие выражения равны `True`? Выберите все верные ответы.',
      options: [
        {
          text: '`3 in [1, 2, 3]`',
          correct: true,
        },
        {
          text: '`[1, 2] in [1, 2, 3]`',
          correct: false,
        },
        {
          text: '`len([1, [2, 3]]) == 3`',
          correct: false,
        },
        {
          text: '`max([3, 10, 7]) == 10`',
          correct: true,
        },
        {
          text: '`[1, 2] + [3] == [1, 2, 3]`',
          correct: true,
        },
        {
          text: '`5 not in [15, 25]`',
          correct: true,
        },
        {
          text: '`min([5, 2, 8]) == 2`',
          correct: true,
        },
      ],
    },
    {
      id: '6.2-15',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\nnums = [3, 1, 2]\nbackup = nums.copy()\nnums.sort()\ndesc = sorted(backup, reverse=True)\nprint(nums[0] + backup[0] + desc[0])\n```',
      answer: '7',
    },
    {
      id: '6.2-16',
      kind: 'code',
      prompt:
        '**Температура за неделю**\\\nДачник записывал температуру воздуха в полдень несколько дней подряд. Первые `k` дней градусник висел на солнце и показывал неверно, эти записи нужно отбросить. По остальным дням дачник хочет знать самую низкую и самую высокую температуру, перепад между ними и то, насколько изменилась температура от первого учтённого дня к последнему.\\\nНапишите программу, которая читает записи и выводит итог.\n\n**Дополнительная информация**\\\nДля решения следует использовать списочное выражение, оператор `del` со срезом, функции `min()` и `max()` и отрицательную индексацию.\n\n**Формат ввода**\\\nПервая строка: число `k`. Вторая строка: температуры через пробел (целые числа). После отбрасывания первых `k` записей остаётся хотя бы одна.\n\n**Формат вывода**\\\nЧетыре строки: `Минимум: <число>`, `Максимум: <число>`, `Перепад: <число>`, `Изменение: <последняя температура минус первая>`.',
      tests: [
        {
          input: '2\n30 28 12 15 9 -2 4 18 11',
          output: 'Минимум: -2\nМаксимум: 18\nПерепад: 20\nИзменение: -1',
          example: true,
        },
        {
          input: '0\n5',
          output: 'Минимум: 5\nМаксимум: 5\nПерепад: 0\nИзменение: 0',
          example: false,
        },
        {
          input: '1\n40 -10 -3 -7',
          output: 'Минимум: -10\nМаксимум: -3\nПерепад: 7\nИзменение: 3',
          example: false,
        },
        {
          input: '3\n1 1 1 0 0 0 1',
          output: 'Минимум: 0\nМаксимум: 1\nПерепад: 1\nИзменение: 1',
          example: false,
        },
      ],
    },
    {
      id: '6.2-17',
      kind: 'code',
      prompt:
        '**Оценки за четверть**\\\nВ электронном журнале у ученика есть список оценок за четверть. Классный руководитель хочет видеть, сколько у ученика пятёрок и двоек, и общий итог: ученик под угрозой, если среди оценок есть хотя бы одна двойка, и отличник, если все его оценки пятёрки.\\\nНапишите программу, которая читает оценки и выводит отчёт.\n\n**Дополнительная информация**\\\nДля решения следует использовать списочное выражение, метод `count()`, оператор `in` и функцию `all()`.\n\n**Формат ввода**\\\nОдна строка: оценки от 2 до 5 через пробел (хотя бы одна).\n\n**Формат вывода**\\\nТри строки: `Пятёрок: <число>`, `Двоек: <число>`, затем итог: `Под угрозой`, `Отличник` или `Всё хорошо`.',
      tests: [
        {
          input: '5 4 5 3 5 2 4',
          output: 'Пятёрок: 3\nДвоек: 1\nПод угрозой',
          example: true,
        },
        {
          input: '5 5 5',
          output: 'Пятёрок: 3\nДвоек: 0\nОтличник',
          example: false,
        },
        {
          input: '4 5 5',
          output: 'Пятёрок: 2\nДвоек: 0\nВсё хорошо',
          example: false,
        },
        {
          input: '3 3 4',
          output: 'Пятёрок: 0\nДвоек: 0\nВсё хорошо',
          example: false,
        },
        {
          input: '2',
          output: 'Пятёрок: 0\nДвоек: 1\nПод угрозой',
          example: false,
        },
        {
          input: '2 2 5 2',
          output: 'Пятёрок: 1\nДвоек: 3\nПод угрозой',
          example: false,
        },
      ],
    },
    {
      id: '6.2-18',
      kind: 'code',
      prompt:
        '**Дорогие покупки в чеках**\\\nПокупку оплатили двумя чеками. Бухгалтер проверяет оба чека вместе и хочет видеть только позиции дороже 1000 рублей, от самой дорогой к самой дешёвой, а также их количество.\\\nНапишите программу, которая читает цены из двух чеков и выводит дорогие позиции.\n\n**Дополнительная информация**\\\nДля решения следует использовать оператор `+`, списочное выражение с условием, функции `len()` и `sorted()` и метод `join()`.\n\n**Формат ввода**\\\nДве строки: цены первого и второго чека через пробел (целые положительные числа, в каждом чеке хотя бы одна).\n\n**Формат вывода**\\\nЕсли дорогих позиций нет, одна строка `Дорогих покупок нет`. Иначе две строки: `Дорогих: <число>` и сами цены через пробел по убыванию.',
      tests: [
        {
          input: '350 1200 89\n5400 1000 2300',
          output: 'Дорогих: 3\n5400 2300 1200',
          example: true,
        },
        {
          input: '100 200\n1000',
          output: 'Дорогих покупок нет',
          example: false,
        },
        {
          input: '1001\n15',
          output: 'Дорогих: 1\n1001',
          example: false,
        },
        {
          input: '3000 15\n3000 2999',
          output: 'Дорогих: 3\n3000 3000 2999',
          example: false,
        },
      ],
    },
    {
      id: '6.2-19',
      kind: 'code',
      prompt:
        '**Пьедестал забега**\\\nНа школьном забеге записали время каждого участника в секундах в порядке номеров (участник 1, участник 2 и т. д.). Нужно вывести три лучших времени и номер победителя. Если у нескольких участников лучшее время одинаковое, победителем считается участник с меньшим номером.\\\nНапишите программу, которая читает результаты и выводит итог.\n\n**Дополнительная информация**\\\nДля решения следует использовать методы `copy()`, `sort()` и `index()`, срезы и функцию `min()`.\n\n**Формат ввода**\\\nОдна строка: времена через пробел (целые положительные числа, участников не меньше трёх).\n\n**Формат вывода**\\\nДве строки: `Лучшие: <три времени через пробел по возрастанию>` и `Победитель: участник <номер>`.',
      tests: [
        {
          input: '74 69 81 66 70',
          output: 'Лучшие: 66 69 70\nПобедитель: участник 4',
          example: true,
        },
        {
          input: '60 60 60',
          output: 'Лучшие: 60 60 60\nПобедитель: участник 1',
          example: false,
        },
        {
          input: '90 85 80 75',
          output: 'Лучшие: 75 80 85\nПобедитель: участник 4',
          example: false,
        },
        {
          input: '55 70 55 61',
          output: 'Лучшие: 55 55 61\nПобедитель: участник 1',
          example: false,
        },
      ],
    },
    {
      id: '6.2-20',
      kind: 'code',
      prompt:
        '**Журнал посетителей**\\\nОхранник бизнес-центра записывает номер пропуска каждый раз, когда человек проходит через турникет. Один человек может пройти несколько раз. Нужно получить список людей, побывавших в здании, в порядке их первого прохода, и число повторных проходов.\\\nНапишите программу, которая читает номера пропусков и выводит итог.\n\n**Дополнительная информация**\\\nДля решения следует использовать пустой список, созданный функцией `list()`, метод `append()`, оператор `not in` и функцию `len()`.\n\n**Формат ввода**\\\nОдна строка: номера пропусков через пробел (целые положительные числа, хотя бы один).\n\n**Формат вывода**\\\nДве строки: номера без повторов через пробел в порядке первого появления, затем `Повторных проходов: <число>`.',
      tests: [
        {
          input: '105 230 105 47 230 105 12',
          output: '105 230 47 12\nПовторных проходов: 3',
          example: true,
        },
        {
          input: '1 2 3',
          output: '1 2 3\nПовторных проходов: 0',
          example: false,
        },
        {
          input: '7 7 7 7',
          output: '7\nПовторных проходов: 3',
          example: false,
        },
        {
          input: '42',
          output: '42\nПовторных проходов: 0',
          example: false,
        },
      ],
    },
    {
      id: '6.2-21',
      kind: 'code',
      prompt:
        '**Продажи сети магазинов**\\\nВ сети `n` магазинов. Для каждого магазина известны продажи за несколько дней (у всех магазинов одинаковое число дней). Директор хочет видеть выручку каждого магазина, номер лучшего магазина и самую большую выручку за один день по всей сети.\\\nНапишите программу, которая читает таблицу продаж и выводит отчёт.\n\n**Дополнительная информация**\\\nДля решения следует использовать список списков, цикл по индексам, функцию `max()` и списочное выражение с несколькими `for`.\n\n**Формат ввода**\\\nПервая строка: `n`. Далее `n` строк: продажи одного магазина по дням через пробел (целые неотрицательные числа).\n\n**Формат вывода**\\\n`n` строк вида `Магазин <номер>: <сумма>`, затем `Лучший магазин: <номер>` (при равенстве с меньшим номером) и `Рекорд дня: <число>`.',
      tests: [
        {
          input: '3\n100 200 150\n300 50 90\n80 80 400',
          output:
            'Магазин 1: 450\nМагазин 2: 440\nМагазин 3: 560\nЛучший магазин: 3\nРекорд дня: 400',
          example: true,
        },
        {
          input: '1\n10 20',
          output: 'Магазин 1: 30\nЛучший магазин: 1\nРекорд дня: 20',
          example: false,
        },
        {
          input: '2\n5 5\n6 4',
          output: 'Магазин 1: 10\nМагазин 2: 10\nЛучший магазин: 1\nРекорд дня: 6',
          example: false,
        },
        {
          input: '4\n0 0 0\n1 2 3\n9 0 0\n3 3 0',
          output:
            'Магазин 1: 0\nМагазин 2: 6\nМагазин 3: 9\nМагазин 4: 6\nЛучший магазин: 3\nРекорд дня: 9',
          example: false,
        },
      ],
    },
    {
      id: '6.2-22',
      kind: 'code',
      prompt:
        '**Оценки судей**\\\nНа соревнованиях по фигурному катанию выступление оценивают несколько судей. Чтобы один пристрастный судья не повлиял на итог, самую высокую и самую низкую оценку отбрасывают (если таких оценок несколько, отбрасывается только одна из них), а остальные складывают.\\\nНапишите программу, которая читает оценки судей и выводит оставшиеся оценки и их сумму.\n\n**Дополнительная информация**\\\nДля решения следует использовать методы `sort()`, `pop()` и `remove()` и функцию `min()`.\n\n**Формат ввода**\\\nОдна строка: оценки судей через пробел (целые числа от 0 до 10, судей не меньше трёх).\n\n**Формат вывода**\\\nДве строки: оставшиеся оценки через пробел по возрастанию, затем `Сумма: <число>`.',
      tests: [
        {
          input: '7 9 8 10 6',
          output: '7 8 9\nСумма: 24',
          example: true,
        },
        {
          input: '5 5 5',
          output: '5\nСумма: 5',
          example: false,
        },
        {
          input: '10 0 10 3',
          output: '3 10\nСумма: 13',
          example: false,
        },
        {
          input: '4 8 6 8 2 7',
          output: '4 6 7 8\nСумма: 25',
          example: false,
        },
      ],
    },
    {
      id: '6.2-23',
      kind: 'code',
      prompt:
        '**Схема зала**\\\nВ кинотеатре кассир видит ряд как строку символов: свободное место обозначено точкой `.`, занятое буквой `X`. Места нумеруются с единицы слева направо.\\\nНапишите программу, которая читает число мест в ряду и номера занятых мест и выводит схему ряда и число свободных мест.\n\n**Дополнительная информация**\\\nДля решения следует использовать функцию `list()`, изменение элемента по индексу и методы `join()` и `count()`.\n\n**Формат ввода**\\\nПервая строка: число мест в ряду `n`. Вторая строка: номера занятых мест через пробел (хотя бы один, без повторов, от 1 до `n`).\n\n**Формат вывода**\\\nДве строки: схема ряда из `n` символов, затем `Свободно: <число>`.',
      tests: [
        {
          input: '5\n2 4',
          output: '.X.X.\nСвободно: 3',
          example: true,
        },
        {
          input: '3\n1 2 3',
          output: 'XXX\nСвободно: 0',
          example: false,
        },
        {
          input: '1\n1',
          output: 'X\nСвободно: 0',
          example: false,
        },
        {
          input: '8\n8 1',
          output: 'X......X\nСвободно: 6',
          example: false,
        },
      ],
    },
  ],
  '6.3': [
    {
      id: '6.3-1',
      kind: 'multi',
      prompt: 'Какие утверждения о кортежах верны? Выберите все верные ответы.',
      options: [
        {
          text: 'Кортеж это упорядоченная коллекция, и у каждого элемента есть индекс',
          correct: true,
        },
        {
          text: 'Все элементы кортежа должны быть одного типа',
          correct: false,
        },
        {
          text: 'Пустой кортеж можно создать записью `()` или функцией `tuple()`',
          correct: true,
        },
        {
          text: 'Срез кортежа возвращает список',
          correct: false,
        },
        {
          text: 'Изменить, удалить или добавить элемент кортежа на месте нельзя',
          correct: true,
        },
        {
          text: 'Чтобы изменить кортеж, у него есть метод `append()`',
          correct: false,
        },
      ],
    },
    {
      id: '6.3-2',
      kind: 'multi',
      prompt: 'После каких записей в переменной `t` окажется кортеж? Выберите все верные ответы.',
      options: [
        {
          text: '`t = (5,)`',
          correct: true,
        },
        {
          text: '`t = (5)`',
          correct: false,
        },
        {
          text: '`t = 5,`',
          correct: true,
        },
        {
          text: '`t = 3, 5`',
          correct: true,
        },
        {
          text: '`t = [3, 5]`',
          correct: false,
        },
        {
          text: '`t = tuple("ab")`',
          correct: true,
        },
      ],
    },
    {
      id: '6.3-3',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\nnumbers = (5, 3, 5, 1, 5)\nprint(numbers.count(5) + numbers.index(1))\n```',
      answer: '6',
    },
    {
      id: '6.3-4',
      kind: 'multi',
      prompt:
        'Дан кортеж `t = (3, 1, 2)`. Какие строки выполнятся без ошибки? Выберите все верные ответы.',
      options: [
        {
          text: '`print(t.count(1))`',
          correct: true,
        },
        {
          text: '`t.sort()`',
          correct: false,
        },
        {
          text: '`print(sorted(t))`',
          correct: true,
        },
        {
          text: '`t.append(4)`',
          correct: false,
        },
        {
          text: '`print(t.index(2))`',
          correct: true,
        },
        {
          text: '`del t[0]`',
          correct: false,
        },
        {
          text: '`print(len(t))`',
          correct: true,
        },
      ],
    },
    {
      id: '6.3-5',
      kind: 'single',
      prompt: 'Что выведет программа?\n\n```python\nprint(tuple("ab") + tuple(range(2)))\n```',
      options: [
        {
          text: "`('ab', 0, 1)`",
          correct: false,
        },
        {
          text: "`('a', 'b', 0, 1)`",
          correct: true,
        },
        {
          text: "`('a', 'b', 0, 1, 2)`",
          correct: false,
        },
        {
          text: "`['a', 'b', 0, 1]`",
          correct: false,
        },
      ],
    },
    {
      id: '6.3-6',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nnumbers = (10, 20, 30, 40, 50)\nprint(numbers[-2], numbers[1:3])\n```',
      options: [
        {
          text: '`40 [20, 30]`',
          correct: false,
        },
        {
          text: '`30 (20, 30)`',
          correct: false,
        },
        {
          text: '`40 (20, 30, 40)`',
          correct: false,
        },
        {
          text: '`40 (20, 30)`',
          correct: true,
        },
      ],
    },
    {
      id: '6.3-7',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nnumbers = (1, 2, 3)\nnumbers[0] = 9\nprint(numbers)\n```',
      options: [
        {
          text: '`(9, 2, 3)`',
          correct: false,
        },
        {
          text: '`[9, 2, 3]`',
          correct: false,
        },
        {
          text: 'ошибку `TypeError`',
          correct: true,
        },
        {
          text: '`(1, 2, 3)`',
          correct: false,
        },
      ],
    },
    {
      id: '6.3-8',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\npoint = (3, 5, 7)\npoint = point[:1] + (0,) + point[2:]\nprint(point)\n```',
      answer: '(3, 0, 7)',
    },
    {
      id: '6.3-9',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nnumbers = (3, 1, 2)\nitems = list(numbers)\nitems.append(0)\nnumbers = tuple(sorted(items))\nprint(numbers)\n```',
      options: [
        {
          text: '`(0, 1, 2, 3)`',
          correct: true,
        },
        {
          text: '`[0, 1, 2, 3]`',
          correct: false,
        },
        {
          text: '`(3, 1, 2)`',
          correct: false,
        },
        {
          text: 'ошибку: кортеж нельзя изменить',
          correct: false,
        },
      ],
    },
    {
      id: '6.3-10',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\na = 5\nb = 7\na, b = b, a + b\nprint(a, b)\n```',
      answer: '7 12',
    },
    {
      id: '6.3-11',
      kind: 'single',
      prompt: 'Что выведет программа?\n\n```python\nx, y = (1, 2, 3)\nprint(x, y)\n```',
      options: [
        {
          text: '`1 2`',
          correct: false,
        },
        {
          text: '`1 (2, 3)`',
          correct: false,
        },
        {
          text: 'ошибку `ValueError`',
          correct: true,
        },
        {
          text: '`2 3`',
          correct: false,
        },
      ],
    },
    {
      id: '6.3-12',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\nresult = ""\nfor letter, count in [("a", 2), ("b", 0), ("c", 3)]:\n    result = result + letter * count\nprint(result)\n```',
      answer: 'aaccc',
    },
    {
      id: '6.3-13',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nnumbers = (3, 1, 2)\nordered = sorted(numbers)\nprint(ordered, numbers)\n```',
      options: [
        {
          text: '`(1, 2, 3) (3, 1, 2)`',
          correct: false,
        },
        {
          text: '`[1, 2, 3] (3, 1, 2)`',
          correct: true,
        },
        {
          text: '`[1, 2, 3] [1, 2, 3]`',
          correct: false,
        },
        {
          text: '`(1, 2, 3) (1, 2, 3)`',
          correct: false,
        },
      ],
    },
    {
      id: '6.3-14',
      kind: 'multi',
      prompt: 'Какие выражения равны `True`? Выберите все верные ответы.',
      options: [
        {
          text: '`2 in (1, 2, 3)`',
          correct: true,
        },
        {
          text: '`(1, 2) in (1, 2, 3)`',
          correct: false,
        },
        {
          text: '`(1, 2) + (3,) == (1, 2, 3)`',
          correct: true,
        },
        {
          text: '`len((1, (2, 3))) == 3`',
          correct: false,
        },
        {
          text: '`max((4, 1, 7)) - min((4, 1, 7)) == 6`',
          correct: true,
        },
        {
          text: '`(1, 2, 2).count(2) == 2`',
          correct: true,
        },
        {
          text: '`("a", "b").index("b") == 2`',
          correct: false,
        },
        {
          text: '`5 not in (15, 25)`',
          correct: true,
        },
      ],
    },
    {
      id: '6.3-15',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\nvalues = 10, 20, 30\nprint(values[1] + len(values))\n```',
      answer: '23',
    },
    {
      id: '6.3-16',
      kind: 'code',
      prompt:
        '**Сколько дней в месяце**\\\nКалендарю нужно по номеру месяца выводить его название и число дней (год не високосный).\\\nНапишите программу, которая читает номер месяца и выводит его название и число дней.\n\n**Дополнительная информация**\\\nНазвания и длины месяцев не меняются, поэтому их удобно хранить в двух кортежах:\\\n`names = ("январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь")`\\\n`days = (31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31)`\\\nДля решения следует использовать индексацию.\n\n**Формат ввода**\\\nОдна строка: номер месяца от 1 до 12.\n\n**Формат вывода**\\\nОдна строка: `<название>: <дней> дней` (так и пишите `дней`, без согласования).',
      tests: [
        {
          input: '2',
          output: 'февраль: 28 дней',
          example: true,
        },
        {
          input: '1',
          output: 'январь: 31 дней',
          example: false,
        },
        {
          input: '12',
          output: 'декабрь: 31 дней',
          example: false,
        },
        {
          input: '9',
          output: 'сентябрь: 30 дней',
          example: false,
        },
      ],
    },
    {
      id: '6.3-17',
      kind: 'code',
      prompt:
        '**День недели через k дней**\\\nПланировщик задач должен сказать, на какой день недели выпадет дедлайн. Известен сегодняшний день недели и через сколько дней дедлайн.\\\nЕсли дедлайн выпадает на субботу или воскресенье, его переносят на ближайший понедельник, и программа должна сообщить об этом.\n\n**Дополнительная информация**\\\nДни недели удобно хранить в кортеже:\\\n`week = ("понедельник", "вторник", "среда", "четверг", "пятница", "суббота", "воскресенье")`\\\nДля решения следует использовать метод `index()`, оператор `in` и индексацию.\n\n**Формат ввода**\\\nДве строки: сегодняшний день недели строчными буквами, число дней до дедлайна (целое неотрицательное).\n\n**Формат вывода**\\\nОдна строка: день недели дедлайна. Если он выпал на выходной, вместо этого строка `понедельник (перенос)`.',
      tests: [
        {
          input: 'среда\n8',
          output: 'четверг',
          example: true,
        },
        {
          input: 'понедельник\n0',
          output: 'понедельник',
          example: false,
        },
        {
          input: 'пятница\n1',
          output: 'понедельник (перенос)',
          example: false,
        },
        {
          input: 'воскресенье\n1',
          output: 'понедельник',
          example: false,
        },
        {
          input: 'вторник\n100',
          output: 'четверг',
          example: false,
        },
        {
          input: 'четверг\n2',
          output: 'понедельник (перенос)',
          example: false,
        },
      ],
    },
    {
      id: '6.3-18',
      kind: 'code',
      prompt:
        '**Самая дальняя точка**\\\nКурьер отметил на карте точки доставки координатами относительно склада: склад находится в точке `(0, 0)`. Нужно найти точку, которая дальше всех от склада. Расстояние сравнивайте по сумме квадратов координат `x * x + y * y`: чем она больше, тем точка дальше. Если таких точек несколько, выберите ту, что идёт раньше.\\\nНапишите программу, которая читает точки и выводит самую дальнюю.\n\n**Дополнительная информация**\\\nДля решения следует использовать список кортежей и распаковку в цикле `for`.\n\n**Формат ввода**\\\nПервая строка: число точек `n` (не меньше 1). Далее `n` строк: координаты точки `x` и `y` через пробел (целые числа).\n\n**Формат вывода**\\\nОдна строка: самая дальняя точка в виде кортежа, как его выводит `print()`, например `(3, -4)`.',
      tests: [
        {
          input: '3\n1 2\n3 -4\n0 0',
          output: '(3, -4)',
          example: true,
        },
        {
          input: '1\n0 0',
          output: '(0, 0)',
          example: false,
        },
        {
          input: '2\n5 0\n0 5',
          output: '(5, 0)',
          example: false,
        },
        {
          input: '4\n1 1\n-2 2\n2 -1\n0 -3',
          output: '(0, -3)',
          example: false,
        },
      ],
    },
    {
      id: '6.3-19',
      kind: 'code',
      prompt:
        '**Кролики Фибоначчи**\\\nВ задаче Фибоначчи число пар кроликов в каждом месяце равно сумме чисел пар за два предыдущих месяца. В первый и во второй месяц пара одна. Получается последовательность 1, 1, 2, 3, 5, 8, 13, …\\\nНапишите программу, которая читает номер месяца `n` и выводит, сколько пар кроликов будет в этом месяце.\n\n**Дополнительная информация**\\\nДля решения следует использовать распаковку.\n\n**Формат ввода**\\\nОдна строка: целое число `n` от 1 до 90.\n\n**Формат вывода**\\\nОдна строка: число пар кроликов в месяце `n`.',
      tests: [
        {
          input: '10',
          output: '55',
          example: true,
        },
        {
          input: '1',
          output: '1',
          example: false,
        },
        {
          input: '2',
          output: '1',
          example: false,
        },
        {
          input: '3',
          output: '2',
          example: false,
        },
        {
          input: '50',
          output: '12586269025',
          example: false,
        },
      ],
    },
    {
      id: '6.3-20',
      kind: 'code',
      prompt:
        '**Автомобильный номер**\\\nВ российских автомобильных номерах используются только 12 букв, у которых есть похожая латинская пара: `А В Е К М Н О Р С Т У Х`. Основная часть номера устроена так: буква, три цифры, две буквы, например `А123ВС`.\\\nНапишите программу, которая проверяет, подходит ли строка под этот формат.\n\n**Дополнительная информация**\\\nДля решения следует использовать кортеж допустимых букв, оператор `in`, функцию `len()`, срезы и отрицательную индексацию.\n\n**Формат ввода**\\\nОдна строка без пробелов.\n\n**Формат вывода**\\\n`Подходит` или `Не подходит`.',
      tests: [
        {
          input: 'А123ВС',
          output: 'Подходит',
          example: true,
        },
        {
          input: 'Б123ВС',
          output: 'Не подходит',
          example: false,
        },
        {
          input: 'Х999ХХ',
          output: 'Подходит',
          example: false,
        },
        {
          input: 'А12ВС',
          output: 'Не подходит',
          example: false,
        },
        {
          input: 'А1234С',
          output: 'Не подходит',
          example: false,
        },
        {
          input: 'A123BC',
          output: 'Не подходит',
          example: false,
        },
        {
          input: 'АВС123',
          output: 'Не подходит',
          example: false,
        },
      ],
    },
    {
      id: '6.3-21',
      kind: 'code',
      prompt:
        '**Замена урока**\\\nРасписание на день утверждено и хранится в кортеже, чтобы его не испортили случайно. Но иногда урок заменяют: завуч указывает номер урока (с единицы) и новый предмет. Нужно получить новое расписание, а старое оставить для отчёта.\\\nНапишите программу, которая читает расписание и замену и выводит оба расписания.\n\n**Дополнительная информация**\\\nДля решения следует использовать функции `tuple()` и `list()`, распаковку и метод `join()`.\n\n**Формат ввода**\\\nПервая строка: предметы через пробел. Вторая строка: номер урока и новый предмет через пробел.\n\n**Формат вывода**\\\nДве строки: `Было: <предметы через пробел>` и `Стало: <предметы через пробел>`.',
      tests: [
        {
          input: 'математика русский физика\n2 история',
          output: 'Было: математика русский физика\nСтало: математика история физика',
          example: true,
        },
        {
          input: 'химия\n1 биология',
          output: 'Было: химия\nСтало: биология',
          example: false,
        },
        {
          input: 'алгебра геометрия информатика литература\n4 английский',
          output:
            'Было: алгебра геометрия информатика литература\nСтало: алгебра геометрия информатика английский',
          example: false,
        },
      ],
    },
    {
      id: '6.3-22',
      kind: 'code',
      prompt:
        '**Итоги голосования**\\\nВ классе выбирают старосту. Список кандидатов утверждён заранее, а каждый ученик пишет на бюллетене фамилию одного из кандидатов. Нужно вывести, сколько голосов получил каждый кандидат (кандидаты по алфавиту), и победителя. Если у нескольких кандидатов поровну голосов, побеждает тот, кто раньше стоит в списке кандидатов.\\\nНапишите программу, которая читает кандидатов и бюллетени и выводит итоги.\n\n**Дополнительная информация**\\\nДля решения следует использовать функцию `tuple()`, методы `count()` и `index()` и функции `sorted()` и `max()`.\n\n**Формат ввода**\\\nПервая строка: фамилии кандидатов через пробел (без повторов). Вторая строка: фамилии из бюллетеней через пробел, каждая из списка кандидатов.\n\n**Формат вывода**\\\nДля каждого кандидата строка `<фамилия>: <голосов>`, кандидаты по алфавиту (в порядке, который даёт функция `sorted()`), затем строка `Победитель: <фамилия>`.',
      tests: [
        {
          input: 'Иванов Петров Сидоров\nПетров Иванов Петров Сидоров Петров',
          output: 'Иванов: 1\nПетров: 3\nСидоров: 1\nПобедитель: Петров',
          example: true,
        },
        {
          input: 'Яковлева Абрамов\nАбрамов Яковлева',
          output: 'Абрамов: 1\nЯковлева: 1\nПобедитель: Яковлева',
          example: false,
        },
        {
          input: 'Орлов\nОрлов Орлов',
          output: 'Орлов: 2\nПобедитель: Орлов',
          example: false,
        },
        {
          input: 'Белов Антонов\nАнтонов',
          output: 'Антонов: 1\nБелов: 0\nПобедитель: Антонов',
          example: false,
        },
      ],
    },
  ],
  '6.4': [
    {
      id: '6.4-1',
      kind: 'multi',
      prompt: 'Какие утверждения о множествах верны? Выберите все верные ответы.',
      options: [
        {
          text: 'Во множестве каждое значение хранится только один раз',
          correct: true,
        },
        {
          text: 'У элементов множества нет индексов, потому что порядок не фиксирован',
          correct: true,
        },
        {
          text: 'Пустые фигурные скобки `{}` создают пустое множество',
          correct: false,
        },
        {
          text: 'Множество изменяемое: в него можно добавлять элементы и удалять их',
          correct: true,
        },
        {
          text: 'Элементом множества может быть список',
          correct: false,
        },
        {
          text: '`sorted()` возвращает отсортированное множество',
          correct: false,
        },
        {
          text: 'Оператор `|` добавляет элементы второго множества в первое, меняя его',
          correct: false,
        },
      ],
    },
    {
      id: '6.4-2',
      kind: 'multi',
      prompt:
        'После каких записей в переменной `items` окажется множество? Выберите все верные ответы.',
      options: [
        {
          text: '`items = set()`',
          correct: true,
        },
        {
          text: '`items = {}`',
          correct: false,
        },
        {
          text: '`items = {1, 2}`',
          correct: true,
        },
        {
          text: '`items = set("ab")`',
          correct: true,
        },
        {
          text: '`items = {(1, 2), (3, 4)}`',
          correct: true,
        },
        {
          text: '`items = {[1, 2], [3, 4]}`',
          correct: false,
        },
      ],
    },
    {
      id: '6.4-3',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\ncolors = {"red", "green"}\ncolors.add("red")\ncolors.discard("blue")\nprint(len(colors))\n```',
      answer: '2',
    },
    {
      id: '6.4-4',
      kind: 'multi',
      prompt:
        'Дано множество `numbers = {3, 1, 2}`. Какие строки выполнятся без ошибки? Выберите все верные ответы.',
      options: [
        {
          text: '`numbers.add(5)`',
          correct: true,
        },
        {
          text: '`print(numbers[0])`',
          correct: false,
        },
        {
          text: '`numbers.discard(7)`',
          correct: true,
        },
        {
          text: '`numbers.remove(7)`',
          correct: false,
        },
        {
          text: '`print(sorted(numbers)[0])`',
          correct: true,
        },
        {
          text: '`numbers.append(4)`',
          correct: false,
        },
        {
          text: '`print(len(numbers))`',
          correct: true,
        },
      ],
    },
    {
      id: '6.4-5',
      kind: 'input',
      prompt: 'Что выведет программа? Впишите вывод.\n\n```python\nprint(len(set("колокол")))\n```',
      answer: '3',
    },
    {
      id: '6.4-6',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nletters = set()\nfor symbol in "abracadabra":\n    letters.add(symbol)\nprint(sorted(letters))\n```',
      options: [
        {
          text: "`['a', 'b', 'r', 'c', 'd']`",
          correct: false,
        },
        {
          text: "`{'a', 'b', 'c', 'd', 'r'}`",
          correct: false,
        },
        {
          text: "`['a', 'b', 'c', 'd', 'r']`",
          correct: true,
        },
        {
          text: "`['a', 'a', 'a', 'a', 'a', 'b', 'b', 'c', 'd', 'r', 'r']`",
          correct: false,
        },
      ],
    },
    {
      id: '6.4-7',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nfirst = {1, 2, 3, 4}\nsecond = {3, 4, 5}\nprint(sorted(first & second), sorted(first - second))\n```',
      options: [
        {
          text: '`[3, 4] [1, 2]`',
          correct: true,
        },
        {
          text: '`[1, 2] [3, 4]`',
          correct: false,
        },
        {
          text: '`[3, 4] [1, 2, 5]`',
          correct: false,
        },
        {
          text: '`[1, 2, 3, 4, 5] [1, 2]`',
          correct: false,
        },
      ],
    },
    {
      id: '6.4-8',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\nprint(len({1, 2, 3} | {3, 4, 5}), len({1, 2, 3} ^ {3, 4, 5}))\n```',
      answer: '5 4',
    },
    {
      id: '6.4-9',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nfirst = {1, 2}\nsecond = {2, 3}\nunion = first | second\nprint(len(first), len(union))\n```',
      options: [
        {
          text: '`3 3`',
          correct: false,
        },
        {
          text: '`2 3`',
          correct: true,
        },
        {
          text: '`2 4`',
          correct: false,
        },
        {
          text: '`3 4`',
          correct: false,
        },
      ],
    },
    {
      id: '6.4-10',
      kind: 'multi',
      prompt: 'Какие выражения равны `True`? Выберите все верные ответы.',
      options: [
        {
          text: '`{1, 2} <= {1, 2, 3}`',
          correct: true,
        },
        {
          text: '`{3, 2, 1} == {1, 2, 3}`',
          correct: true,
        },
        {
          text: '`{1, 2, 3} >= {1, 4}`',
          correct: false,
        },
        {
          text: '`{1, 2, 2} == {1, 2}`',
          correct: true,
        },
        {
          text: '`{1, 2} <= {2, 3}`',
          correct: false,
        },
        {
          text: '`4 not in {1, 2, 3}`',
          correct: true,
        },
      ],
    },
    {
      id: '6.4-11',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nnumbers = {1, 2, 3}\nnumbers.discard(5)\nnumbers.remove(5)\nprint(numbers)\n```',
      options: [
        {
          text: '`{1, 2, 3}`',
          correct: false,
        },
        {
          text: '`{1, 2, 3, 5}`',
          correct: false,
        },
        {
          text: 'ошибку `TypeError`',
          correct: false,
        },
        {
          text: 'ошибку `KeyError`',
          correct: true,
        },
      ],
    },
    {
      id: '6.4-12',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nnumbers = {10, 20, 30}\nnumbers.pop()\nnumbers.pop()\nprint(len(numbers))\nnumbers.clear()\nprint(len(numbers))\n```',
      options: [
        {
          text: '`3` и `0`',
          correct: false,
        },
        {
          text: '`1` и `1`',
          correct: false,
        },
        {
          text: '`1` и `0`',
          correct: true,
        },
        {
          text: 'ошибку: `pop()` у множества нужен индекс',
          correct: false,
        },
      ],
    },
    {
      id: '6.4-13',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\npoints = {(1, 2), (2, 1), (1, 2)}\nprint(len(points))\n```',
      answer: '2',
    },
    {
      id: '6.4-14',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nnumbers = [5, 3, 5, 1, 3]\nunique = sorted(set(numbers))\nprint(unique, len(numbers) - len(unique))\n```',
      options: [
        {
          text: '`[5, 3, 1] 2`',
          correct: false,
        },
        {
          text: '`{1, 3, 5} 2`',
          correct: false,
        },
        {
          text: '`[1, 3, 5] 2`',
          correct: true,
        },
        {
          text: '`[1, 3, 5] 3`',
          correct: false,
        },
      ],
    },
    {
      id: '6.4-15',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\nvowels = set("аеёиоуыэюя")\ncount = 0\nfor letter in "молоко":\n    if letter in vowels:\n        count = count + 1\nprint(count)\n```',
      answer: '3',
    },
    {
      id: '6.4-16',
      kind: 'code',
      prompt:
        '**Уникальные покупатели**\\\nИнтернет-магазин за день получил несколько заказов. У каждого покупателя есть номер, и один покупатель мог сделать несколько заказов. Маркетолог хочет знать число заказов и число разных покупателей.\\\nНапишите программу, которая читает номера покупателей из заказов и выводит итог.\n\n**Дополнительная информация**\\\nДля решения следует использовать функции `set()` и `len()`.\n\n**Формат ввода**\\\nОдна строка: номера покупателей через пробел (хотя бы один).\n\n**Формат вывода**\\\nДве строки: `Заказов: <число>` и `Покупателей: <число>`.',
      tests: [
        {
          input: '17 4 17 9 4 17',
          output: 'Заказов: 6\nПокупателей: 3',
          example: true,
        },
        {
          input: '1',
          output: 'Заказов: 1\nПокупателей: 1',
          example: false,
        },
        {
          input: '5 6 7 8',
          output: 'Заказов: 4\nПокупателей: 4',
          example: false,
        },
        {
          input: '3 3 3',
          output: 'Заказов: 3\nПокупателей: 1',
          example: false,
        },
      ],
    },
    {
      id: '6.4-17',
      kind: 'code',
      prompt:
        '**Список покупок по рецепту**\\\nДля рецепта нужны определённые продукты. Часть из них уже есть в холодильнике. Нужно составить список покупок: продукты из рецепта, которых нет в холодильнике, в том порядке, в котором они перечислены в рецепте.\\\nНапишите программу, которая читает список продуктов рецепта и список продуктов в холодильнике и выводит, что нужно купить.\n\n**Дополнительная информация**\\\nДля решения следует использовать функцию `set()`, оператор `not in` и метод `join()`.\n\n**Формат ввода**\\\nДве строки: продукты рецепта через пробел (без повторов) и продукты в холодильнике через пробел (хотя бы один). Названия из одного слова.\n\n**Формат вывода**\\\nЕсли всё есть, строка `Всё есть`. Иначе строка `Купить: ` и продукты через запятую с пробелом.',
      tests: [
        {
          input: 'мука яйца молоко сахар соль\nсоль молоко масло',
          output: 'Купить: мука, яйца, сахар',
          example: true,
        },
        {
          input: 'яйца молоко\nмолоко яйца сыр',
          output: 'Всё есть',
          example: false,
        },
        {
          input: 'рис\nгречка',
          output: 'Купить: рис',
          example: false,
        },
        {
          input: 'а б в г\nг',
          output: 'Купить: а, б, в',
          example: false,
        },
      ],
    },
    {
      id: '6.4-18',
      kind: 'code',
      prompt:
        '**Общие друзья**\\\nСоцсеть показывает двум пользователям, сколько у них общих друзей, сколько друзей есть только у первого и сколько всего разных людей в двух списках друзей.\\\nНапишите программу, которая читает два списка друзей и выводит эти три числа.\n\n**Дополнительная информация**\\\nДля решения следует использовать функцию `set()`, операторы `&`, `-` и `|` и функцию `len()`.\n\n**Формат ввода**\\\nДве строки: логины друзей первого и второго пользователя через пробел (хотя бы по одному логину).\n\n**Формат вывода**\\\nТри строки: `Общих: <число>`, `Только у первого: <число>`, `Всего людей: <число>`.',
      tests: [
        {
          input: 'anna max olga ivan\nolga petr anna',
          output: 'Общих: 2\nТолько у первого: 2\nВсего людей: 5',
          example: true,
        },
        {
          input: 'a b\nc d',
          output: 'Общих: 0\nТолько у первого: 2\nВсего людей: 4',
          example: false,
        },
        {
          input: 'x y z\nz y x',
          output: 'Общих: 3\nТолько у первого: 0\nВсего людей: 3',
          example: false,
        },
        {
          input: 'kate\nkate leo mia',
          output: 'Общих: 1\nТолько у первого: 0\nВсего людей: 3',
          example: false,
        },
      ],
    },
    {
      id: '6.4-19',
      kind: 'code',
      prompt:
        '**Панграмма**\\\nШрифтовые дизайнеры проверяют шрифт на фразах, в которых встречаются все буквы алфавита. Такие фразы называют панграммами. Нужно проверить, является ли фраза панграммой русского алфавита (буква `ё` считается отдельной буквой), и если нет, сказать, сколько букв не хватает.\n\n**Дополнительная информация**\\\nВ программе заведите множество всех 33 букв: `set("абвгдеёжзийклмнопрстуфхцчшщъыьэюя")`.\\\nДля решения следует использовать функцию `set()`, метод `lower()`, оператор `-` и функцию `len()`.\n\n**Формат ввода**\\\nОдна строка: фраза (буквы в любом регистре, пробелы и знаки препинания).\n\n**Формат вывода**\\\n`Панграмма` или `Не хватает букв: <число>`.',
      tests: [
        {
          input: 'Съешь же ещё этих мягких французских булок, да выпей чаю!',
          output: 'Панграмма',
          example: true,
        },
        {
          input: 'В чащах юга жил бы цитрус? Да, но фальшивый экземпляр! Ёё',
          output: 'Не хватает букв: 1',
          example: false,
        },
        {
          input: 'Привет, мир!',
          output: 'Не хватает букв: 26',
          example: false,
        },
        {
          input: '123',
          output: 'Не хватает букв: 33',
          example: false,
        },
      ],
    },
    {
      id: '6.4-20',
      kind: 'code',
      prompt:
        '**Повторяющиеся слова**\\\nРедактор проверяет текст на повторы: если слово встречается в тексте больше одного раза, его стоит заменить синонимом. Нужно вывести все слова, которые повторяются.\\\nНапишите программу, которая читает текст и выводит повторяющиеся слова.\n\n**Дополнительная информация**\\\nДля решения следует использовать пустое множество, метод `add()`, оператор `in`, функцию `sorted()` и метод `join()`.\n\n**Формат ввода**\\\nОдна строка: слова через пробел, без знаков препинания. Все слова записаны строчными буквами одного алфавита: только русскими или только латинскими.\n\n**Формат вывода**\\\nЕсли повторов нет, строка `Повторов нет`. Иначе одна строка: сначала `Повторяются: `, затем повторяющиеся слова через запятую с пробелом. Каждое такое слово выводится один раз, даже если в тексте оно встретилось три раза и больше. Слова идут по алфавиту, как в словаре: например, `кот` раньше `пёс`, а `be` раньше `to`.',
      tests: [
        {
          input: 'кот пёс кот мышь пёс кот',
          output: 'Повторяются: кот, пёс',
          example: true,
        },
        {
          input: 'один два три',
          output: 'Повторов нет',
          example: false,
        },
        {
          input: 'а а',
          output: 'Повторяются: а',
          example: false,
        },
        {
          input: 'to be or not to be',
          output: 'Повторяются: be, to',
          example: false,
        },
      ],
    },
    {
      id: '6.4-21',
      kind: 'code',
      prompt:
        '**Парковка**\\\nШлагбаум парковки записывает события: `приехал <номер>`, когда машина заезжает, и `уехал <номер>`, когда выезжает. Иногда камера ошибается и записывает выезд машины, которой на парковке нет: такие записи нужно пропускать. Ночью парковку освобождают полностью, это событие `закрытие`. В конце нужно узнать, какие машины сейчас на парковке.\\\nНапишите программу, которая читает события и выводит итог.\n\n**Дополнительная информация**\\\nДля решения следует использовать методы `add()`, `discard()` и `clear()`, функции `len()` и `sorted()`.\n\n**Формат ввода**\\\nПервая строка: число событий `n`. Далее `n` строк, каждая: `приехал <номер>`, `уехал <номер>` или `закрытие`. Номер записан без пробелов.\n\n**Формат вывода**\\\nСтрока `Машин: <число>`. Если машины есть, следующей строкой их номера через пробел, в порядке, который даёт функция `sorted()`.',
      tests: [
        {
          input: '5\nприехал А111АА\nприехал В222ВВ\nуехал А111АА\nприехал С333СС\nуехал Х999ХХ',
          output: 'Машин: 2\nВ222ВВ С333СС',
          example: true,
        },
        {
          input: '3\nприехал А111АА\nзакрытие\nприехал В222ВВ',
          output: 'Машин: 1\nВ222ВВ',
          example: false,
        },
        {
          input: '2\nприехал А111АА\nприехал А111АА',
          output: 'Машин: 1\nА111АА',
          example: false,
        },
        {
          input: '1\nуехал А111АА',
          output: 'Машин: 0',
          example: false,
        },
      ],
    },
    {
      id: '6.4-22',
      kind: 'code',
      prompt:
        '**Сверка инвентаризации**\\\nДва сотрудника независимо обошли склад и записали, какие предметы там есть. Один и тот же предмет кто-то мог записать несколько раз. Если наборы предметов у них совпадают, инвентаризация сошлась. Иначе нужно вывести предметы, которые записал только один из двоих.\\\nНапишите программу, которая читает два списка и выводит итог сверки.\n\n**Дополнительная информация**\\\nДля решения следует использовать функцию `set()`, операторы `==` и `^` и функцию `sorted()`.\n\n**Формат ввода**\\\nДве строки: предметы, записанные первым и вторым сотрудником, через пробел (хотя бы по одному). Названия из одного слова.\n\n**Формат вывода**\\\n`Совпадает` или строка `Расхождения: ` и предметы через пробел, по алфавиту (в порядке, который даёт функция `sorted()`).',
      tests: [
        {
          input: 'стол стул лампа\nстол шкаф стул',
          output: 'Расхождения: лампа шкаф',
          example: true,
        },
        {
          input: 'стол стул шкаф\nшкаф стол стул',
          output: 'Совпадает',
          example: false,
        },
        {
          input: 'a a b\nb a',
          output: 'Совпадает',
          example: false,
        },
        {
          input: 'x\ny z',
          output: 'Расхождения: x y z',
          example: false,
        },
      ],
    },
    {
      id: '6.4-23',
      kind: 'code',
      prompt:
        '**Робот-пылесос**\\\nРобот-пылесос ездит по полу, разбитому на клетки. Он стартует в клетке `(0, 0)` и получает команды: `U` (вверх, `y` увеличивается на 1), `D` (вниз), `L` (влево, `x` уменьшается на 1), `R` (вправо). Через некоторые клетки он проезжает несколько раз. Нужно узнать, сколько разных клеток он убрал, считая стартовую.\\\nНапишите программу, которая читает команды и выводит число разных клеток.\n\n**Дополнительная информация**\\\nДля решения следует использовать множество кортежей, метод `add()` и функцию `len()`.\n\n**Формат ввода**\\\nОдна строка: команды из букв `U`, `D`, `L`, `R` без пробелов (хотя бы одна).\n\n**Формат вывода**\\\nОдна строка: `Клеток: <число>`.',
      tests: [
        {
          input: 'URDL',
          output: 'Клеток: 4',
          example: true,
        },
        {
          input: 'UD',
          output: 'Клеток: 2',
          example: false,
        },
        {
          input: 'RRLL',
          output: 'Клеток: 3',
          example: false,
        },
        {
          input: 'UUUU',
          output: 'Клеток: 5',
          example: false,
        },
        {
          input: 'URURDLDL',
          output: 'Клеток: 7',
          example: false,
        },
      ],
    },
  ],
  '6.5': [
    {
      id: '6.5-1',
      kind: 'multi',
      prompt: 'Какие утверждения о словарях верны? Выберите все верные ответы.',
      options: [
        {
          text: 'Ключи в словаре не повторяются',
          correct: true,
        },
        {
          text: 'Ключом может быть кортеж',
          correct: true,
        },
        {
          text: 'Ключом может быть список',
          correct: false,
        },
        {
          text: 'Пустые фигурные скобки `{}` создают пустой словарь',
          correct: true,
        },
        {
          text: 'Оператор `in` ищет и среди ключей, и среди значений',
          correct: false,
        },
        {
          text: 'Цикл `for` по словарю перебирает пары (ключ, значение)',
          correct: false,
        },
        {
          text: 'Ключи словаря перебираются в том порядке, в котором их добавляли',
          correct: true,
        },
      ],
    },
    {
      id: '6.5-2',
      kind: 'multi',
      prompt:
        'Дан словарь `ages = {"Аня": 16, "Борис": 17}`. Какие строки выполнятся без ошибки? Выберите все верные ответы.',
      options: [
        {
          text: '`ages["Вера"] = 15`',
          correct: true,
        },
        {
          text: '`print(ages["Вера"])`',
          correct: false,
        },
        {
          text: '`print(ages.get("Вера"))`',
          correct: true,
        },
        {
          text: '`del ages["Вера"]`',
          correct: false,
        },
        {
          text: '`print(ages.pop("Вера", 0))`',
          correct: true,
        },
        {
          text: '`print(ages[0])`',
          correct: false,
        },
        {
          text: '`print(len(ages))`',
          correct: true,
        },
      ],
    },
    {
      id: '6.5-3',
      kind: 'single',
      prompt: 'Что вернёт `d.get(key)` без второго аргумента, если ключа `key` в словаре нет?',
      options: [
        {
          text: '`0`',
          correct: false,
        },
        {
          text: 'пустую строку `""`',
          correct: false,
        },
        {
          text: '`None`',
          correct: true,
        },
        {
          text: 'ничего не вернёт, а вызовет ошибку `KeyError`',
          correct: false,
        },
      ],
    },
    {
      id: '6.5-4',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nprint(dict([("x", 1), ("y", 2), ("x", 3)]))\n```',
      options: [
        {
          text: "`{'x': 1, 'y': 2}`",
          correct: false,
        },
        {
          text: "`{'x': 3, 'y': 2}`",
          correct: true,
        },
        {
          text: "`{'y': 2, 'x': 3}`",
          correct: false,
        },
        {
          text: 'ошибку: ключ `x` повторяется',
          correct: false,
        },
      ],
    },
    {
      id: '6.5-5',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\nprices = {"хлеб": 50}\nprices["хлеб"] = 60\nprices["сыр"] = 300\nprint(len(prices), prices["хлеб"])\n```',
      answer: '2 60',
    },
    {
      id: '6.5-6',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ncapitals = {"Москва": "Россия", "Париж": "Франция"}\nprint("Россия" in capitals, "Москва" in capitals)\n```',
      options: [
        {
          text: '`True True`',
          correct: false,
        },
        {
          text: '`True False`',
          correct: false,
        },
        {
          text: '`False True`',
          correct: true,
        },
        {
          text: '`False False`',
          correct: false,
        },
      ],
    },
    {
      id: '6.5-7',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nages = {"Аня": 16, "Борис": 17}\nfor item in ages:\n    print(item)\n```',
      options: [
        {
          text: '`Аня` и `Борис` на отдельных строках',
          correct: true,
        },
        {
          text: '`16` и `17` на отдельных строках',
          correct: false,
        },
        {
          text: "`('Аня', 16)` и `('Борис', 17)` на отдельных строках",
          correct: false,
        },
        {
          text: '`0` и `1` на отдельных строках',
          correct: false,
        },
      ],
    },
    {
      id: '6.5-8',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\nstock = {"яблоки": 5, "груши": 3, "сливы": 0}\ntotal = 0\nfor name, count in stock.items():\n    if count > 0:\n        total = total + count\nprint(total)\n```',
      answer: '8',
    },
    {
      id: '6.5-9',
      kind: 'single',
      prompt: 'Что выведет программа?\n\n```python\nprint(sorted({"b": 2, "a": 3}))\n```',
      options: [
        {
          text: "`['a', 'b']`",
          correct: true,
        },
        {
          text: '`[2, 3]`',
          correct: false,
        },
        {
          text: "`{'a': 3, 'b': 2}`",
          correct: false,
        },
        {
          text: "`[('a', 3), ('b', 2)]`",
          correct: false,
        },
      ],
    },
    {
      id: '6.5-10',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\ncounts = {}\nfor digit in "1213":\n    counts[digit] = counts.get(digit, 0) + 1\nprint(counts["1"], len(counts))\n```',
      answer: '2 3',
    },
    {
      id: '6.5-11',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ncities = {}\ncities["Россия"] = cities.get("Россия", []) + ["Москва"]\ncities["Россия"] = cities.get("Россия", []) + ["Казань"]\nprint(cities)\n```',
      options: [
        {
          text: "`{'Россия': ['Казань']}`",
          correct: false,
        },
        {
          text: "`{'Россия': ['Москва']}`",
          correct: false,
        },
        {
          text: "`{'Россия': ['Москва', 'Казань']}`",
          correct: true,
        },
        {
          text: 'ошибку `KeyError`',
          correct: false,
        },
      ],
    },
    {
      id: '6.5-12',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ncities = {"Россия": ["Москва", "Казань"]}\ncities["Россия"].append("Сочи")\nprint(len(cities), len(cities["Россия"]))\n```',
      options: [
        {
          text: '`2 3`',
          correct: false,
        },
        {
          text: '`1 3`',
          correct: true,
        },
        {
          text: '`1 2`',
          correct: false,
        },
        {
          text: '`3 3`',
          correct: false,
        },
      ],
    },
    {
      id: '6.5-13',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nmarks = {"a": 1, "b": 2, "c": 3}\nfirst = marks.pop("a")\nmissing = marks.pop("z", 0)\ndel marks["b"]\nprint(first + missing, marks)\n```',
      options: [
        {
          text: "`1 {'c': 3}`",
          correct: true,
        },
        {
          text: "`1 {'b': 2, 'c': 3}`",
          correct: false,
        },
        {
          text: "`0 {'c': 3}`",
          correct: false,
        },
        {
          text: 'ошибку `KeyError`',
          correct: false,
        },
      ],
    },
    {
      id: '6.5-14',
      kind: 'multi',
      prompt: 'Какие выражения равны `True`? Выберите все верные ответы.',
      options: [
        {
          text: '`"a" in {"a": 1}`',
          correct: true,
        },
        {
          text: '`1 in {"a": 1}`',
          correct: false,
        },
        {
          text: '`len({"a": 1, "a": 2}) == 1`',
          correct: true,
        },
        {
          text: '`{"a": 1}.get("b", 5) == 5`',
          correct: true,
        },
        {
          text: '`{"a": 1}.get("b") == 0`',
          correct: false,
        },
        {
          text: '`sorted({"b": 1, "a": 2}) == ["a", "b"]`',
          correct: true,
        },
        {
          text: '`list({"a": 1}.values()) == [1]`',
          correct: true,
        },
      ],
    },
    {
      id: '6.5-15',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nscores = {"x": 1, "y": 2}\nnames = list(scores.keys())\nscores.clear()\nprint(len(scores), names)\n```',
      options: [
        {
          text: '`0 []`',
          correct: false,
        },
        {
          text: "`0 ['x', 'y']`",
          correct: true,
        },
        {
          text: "`2 ['x', 'y']`",
          correct: false,
        },
        {
          text: '`0 [1, 2]`',
          correct: false,
        },
      ],
    },
    {
      id: '6.5-16',
      kind: 'code',
      prompt:
        '**Телефонный справочник**\\\nВ офисе ведут справочник внутренних телефонов. Сначала программа получает справочник, затем несколько запросов: по фамилии нужно найти номер.\n\n**Дополнительная информация**\\\nДля решения следует использовать словарь и оператор `in`.\n\n**Формат ввода**\\\nПервая строка: `n`, число записей. Далее `n` строк вида `<фамилия> <номер>`. Затем строка `m`, число запросов, и `m` строк с фамилиями.\n\n**Формат вывода**\\\nНа каждый запрос одна строка: номер или `Нет в справочнике`.',
      tests: [
        {
          input: '3\nИванов 101\nПетрова 245\nЛи 300\n3\nПетрова\nСидоров\nЛи',
          output: '245\nНет в справочнике\n300',
          example: true,
        },
        {
          input: '1\nСмирнов 7\n1\nСмирнов',
          output: '7',
          example: false,
        },
        {
          input: '2\nОрлов 11\nОрлова 12\n2\nОрлова\nорлов',
          output: '12\nНет в справочнике',
          example: false,
        },
      ],
    },
    {
      id: '6.5-17',
      kind: 'code',
      prompt:
        '**Подсчёт голосов**\\\nНа выборах старосты класса каждый ученик пишет на бумажке фамилию кандидата. Счётная комиссия хочет видеть, сколько голосов у каждого кандидата (в порядке, в котором кандидаты впервые встретились в бюллетенях), и победителя. Если у нескольких кандидатов поровну голосов, побеждает тот, кто раньше встретился в бюллетенях.\n\n**Дополнительная информация**\\\nДля решения следует использовать метод `get()`, функцию `max()` и методы `values()` и `items()`.\n\n**Формат ввода**\\\nПервая строка: `n`, число бюллетеней. Далее `n` строк с фамилиями.\n\n**Формат вывода**\\\nДля каждого кандидата строка `<фамилия>: <голосов>`, затем строка `Староста: <фамилия>`.',
      tests: [
        {
          input: '6\nОрлова\nКим\nОрлова\nЗуев\nКим\nКим',
          output: 'Орлова: 2\nКим: 3\nЗуев: 1\nСтароста: Ким',
          example: true,
        },
        {
          input: '1\nБелов',
          output: 'Белов: 1\nСтароста: Белов',
          example: false,
        },
        {
          input: '4\nКим\nЗуев\nЗуев\nКим',
          output: 'Ким: 2\nЗуев: 2\nСтароста: Ким',
          example: false,
        },
        {
          input: '5\nА\nБ\nВ\nВ\nБ',
          output: 'А: 1\nБ: 2\nВ: 2\nСтароста: Б',
          example: false,
        },
      ],
    },
    {
      id: '6.5-18',
      kind: 'code',
      prompt:
        '**Остатки на складе**\\\nКладовщик записывает движения товаров: поступление со знаком плюс, отгрузку со знаком минус. Вначале склад пуст. В конце дня нужно вывести остатки по каждому товару в порядке, в котором товары впервые упоминались, но товары с нулевым остатком не выводить.\n\n**Дополнительная информация**\\\nДля решения следует использовать методы `get()` и `items()`.\n\n**Формат ввода**\\\nПервая строка: `n`, число записей. Далее `n` строк вида `<товар> <количество>`, количество может быть отрицательным (`-5`). Остаток никогда не уходит в минус.\n\n**Формат вывода**\\\nСтроки `<товар>: <остаток>` для товаров с ненулевым остатком. Если таких нет, строка `Склад пуст`.',
      tests: [
        {
          input: '5\nгвозди 100\nкраска 20\nгвозди -30\nкраска -20\nшурупы 50',
          output: 'гвозди: 70\nшурупы: 50',
          example: true,
        },
        {
          input: '2\nдоски 10\nдоски -10',
          output: 'Склад пуст',
          example: false,
        },
        {
          input: '3\nклей 1\nклей 1\nклей 1',
          output: 'клей: 3',
          example: false,
        },
        {
          input: '4\na 5\nb 6\na -1\nc 0',
          output: 'a: 4\nb: 6',
          example: false,
        },
      ],
    },
    {
      id: '6.5-19',
      kind: 'code',
      prompt:
        '**Списки классов**\\\nЗавуч получает от учителей список учеников вперемешку: у каждого ученика указан класс. Нужно сгруппировать учеников по классам. Классы выводятся в порядке первого появления, ученики внутри класса в порядке ввода.\n\n**Дополнительная информация**\\\nДля решения следует использовать словарь со значениями-списками, методы `get()` и `items()`, функцию `len()` и метод `join()`.\n\n**Формат ввода**\\\nПервая строка: `n`. Далее `n` строк вида `<фамилия> <класс>`.\n\n**Формат вывода**\\\nДля каждого класса строка `<класс> (<число учеников>): <фамилии через запятую с пробелом>`.',
      tests: [
        {
          input: '5\nИванов 10А\nПетров 11Б\nСидорова 10А\nКим 9В\nОрлов 10А',
          output: '10А (3): Иванов, Сидорова, Орлов\n11Б (1): Петров\n9В (1): Ким',
          example: true,
        },
        {
          input: '1\nЗуев 5А',
          output: '5А (1): Зуев',
          example: false,
        },
        {
          input: '3\nА 1\nБ 2\nВ 1',
          output: '1 (2): А, В\n2 (1): Б',
          example: false,
        },
      ],
    },
    {
      id: '6.5-20',
      kind: 'code',
      prompt:
        '**Частые слова в отзыве**\\\nСервис анализирует отзывы покупателей: какие слова повторяются. Регистр не важен (`Отличный` и `отличный` одно слово), знаки препинания в отзыве отсутствуют. Нужно вывести слова, встретившиеся больше одного раза, в порядке первого появления, с числом повторов.\n\n**Дополнительная информация**\\\nДля решения следует использовать методы `lower()`, `get()` и `items()`.\n\n**Формат ввода**\\\nОдна строка: отзыв, слова разделены пробелами.\n\n**Формат вывода**\\\nСтроки `<слово в нижнем регистре> <число>`. Если повторов нет, строка `Повторов нет`.',
      tests: [
        {
          input: 'Очень хороший телефон Очень быстрый и очень удобный телефон',
          output: 'очень 3\nтелефон 2',
          example: true,
        },
        {
          input: 'всё отлично',
          output: 'Повторов нет',
          example: false,
        },
        {
          input: 'да ДА да нет Нет',
          output: 'да 3\nнет 2',
          example: false,
        },
        {
          input: 'one',
          output: 'Повторов нет',
          example: false,
        },
      ],
    },
    {
      id: '6.5-21',
      kind: 'code',
      prompt:
        '**Корзина интернет-магазина**\\\nПокупатель складывает товары в корзину и убирает их. Если товар добавляют повторно, в корзине остаётся одна позиция, но с новой ценой (цена могла измениться). Иногда покупатель пытается убрать товар, которого в корзине нет: такие действия ничего не меняют. Перед оплатой нужно показать содержимое корзины и итоговую сумму.\\\nНапишите программу, которая читает действия покупателя и выводит корзину.\n\n**Дополнительная информация**\\\nДля решения следует использовать метод `pop()`, функцию `sorted()` и метод `values()`.\n\n**Формат ввода**\\\nПервая строка: число действий `n`. Далее `n` строк: `добавить <товар> <цена>` или `убрать <товар>`. Название товара из одного слова, цена целое число.\n\n**Формат вывода**\\\nДля каждого товара в корзине строка `<товар>: <цена>`, товары по алфавиту (в порядке, который даёт функция `sorted()`), затем строка `Итого: <сумма>`. Если корзина пуста, только `Итого: 0`.',
      tests: [
        {
          input:
            '5\nдобавить чай 300\nдобавить сахар 90\nдобавить чай 280\nубрать кофе\nдобавить мёд 450',
          output: 'мёд: 450\nсахар: 90\nчай: 280\nИтого: 820',
          example: true,
        },
        {
          input: '2\nдобавить хлеб 50\nубрать хлеб',
          output: 'Итого: 0',
          example: false,
        },
        {
          input: '1\nубрать сыр',
          output: 'Итого: 0',
          example: false,
        },
        {
          input: '3\nдобавить b 1\nдобавить a 2\nубрать c',
          output: 'a: 2\nb: 1\nИтого: 3',
          example: false,
        },
      ],
    },
    {
      id: '6.5-22',
      kind: 'code',
      prompt:
        '**Разговорник**\\\nТурист составил маленький разговорник: для каждого английского слова записал перевод. Теперь программа должна переводить фразы слово за словом. Если слова нет в разговорнике, оно остаётся без перевода.\\\nНапишите программу, которая читает разговорник и фразу и выводит перевод.\n\n**Дополнительная информация**\\\nДля решения следует использовать функцию `dict()` и метод `get()`.\n\n**Формат ввода**\\\nПервая строка: число записей `n`. Далее `n` строк вида `<слово> <перевод>`. Последняя строка: фраза из слов строчными буквами через пробел.\n\n**Формат вывода**\\\nОдна строка: переведённая фраза, слова через пробел.',
      tests: [
        {
          input: '3\ni я\nlove люблю\ntea чай\ni love green tea',
          output: 'я люблю green чай',
          example: true,
        },
        {
          input: '1\nhello привет\nhello hello',
          output: 'привет привет',
          example: false,
        },
        {
          input: '2\ncat кот\ndog пёс\nbird',
          output: 'bird',
          example: false,
        },
      ],
    },
  ],
  '7.1': [
    {
      id: '7.1-1',
      kind: 'single',
      prompt: 'Чем параметры функции отличаются от аргументов?',
      options: [
        {
          text: 'Параметры перечислены в скобках при объявлении функции, а аргументы это значения, которые передают при вызове',
          correct: true,
        },
        {
          text: 'Аргументы перечислены в скобках при объявлении функции, а параметры это значения, которые передают при вызове',
          correct: false,
        },
        {
          text: 'Параметры это значения, которые функция возвращает через `return`, а аргументы это то, что она принимает',
          correct: false,
        },
        {
          text: 'Ничем, это два названия одного и того же',
          correct: false,
        },
      ],
    },
    {
      id: '7.1-2',
      kind: 'multi',
      prompt: 'Какие утверждения о `return` верны? Выберите все верные ответы.',
      options: [
        {
          text: 'Код после сработавшего `return` выполняется, но его результат отбрасывается',
          correct: false,
        },
        {
          text: 'Как только срабатывает `return`, функция сразу завершается',
          correct: true,
        },
        {
          text: 'В одной функции может быть несколько `return`',
          correct: true,
        },
        {
          text: 'Если в функции нет `return`, она возвращает `None`',
          correct: true,
        },
        {
          text: 'Несколько значений через запятую после `return` приходят в программу списком',
          correct: false,
        },
        {
          text: '`return` выводит значение на экран, поэтому `print` для результата не нужен',
          correct: false,
        },
      ],
    },
    {
      id: '7.1-3',
      kind: 'single',
      prompt: 'Что такое локальная переменная функции?',
      options: [
        {
          text: 'Переменная, которую функция может читать, но не может изменять',
          correct: false,
        },
        {
          text: 'Переменная, которая создана в основной программе перед вызовом функции',
          correct: false,
        },
        {
          text: 'Переменная, которая создаётся при первом вызове функции и затем доступна всей программе',
          correct: false,
        },
        {
          text: 'Переменная, которая доступна только внутри функции и существует лишь во время её выполнения',
          correct: true,
        },
      ],
    },
    {
      id: '7.1-4',
      kind: 'single',
      prompt:
        'Почему `items.append(4)` внутри функции меняет список, переданный в функцию, а `items = [1, 2, 3, 4]` нет?',
      options: [
        {
          text: '`append()` автоматически делает переменную глобальной, как `global`',
          correct: false,
        },
        {
          text: 'Присваивание изменяет внешний список только при возврате его через `return`',
          correct: false,
        },
        {
          text: '`append()` изменяет сам объект, а присваивание создаёт новую локальную переменную, не связанную с внешним списком',
          correct: true,
        },
        {
          text: '`append()` работает с глобальными переменными, а присваивание только с локальными',
          correct: false,
        },
      ],
    },
    {
      id: '7.1-5',
      kind: 'single',
      prompt: 'Для чего нужно ключевое слово `global`?',
      options: [
        {
          text: 'Чтобы значение переменной сохранялось между вызовами функции, оставаясь невидимым снаружи',
          correct: false,
        },
        {
          text: 'Чтобы функция могла прочитать глобальную переменную: без `global` она её не видит',
          correct: false,
        },
        {
          text: 'Чтобы изменить глобальную переменную внутри функции',
          correct: true,
        },
        {
          text: 'Чтобы передать переменную в функцию как аргумент по умолчанию',
          correct: false,
        },
      ],
    },
    {
      id: '7.1-6',
      kind: 'input',
      prompt:
        'Какое значение вернёт функция, в которой нет `return`? Впишите его так, как оно пишется в Python.',
      answer: 'None',
    },
    {
      id: '7.1-7',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ndef double(x):\n    print(x * 2)\n\ny = double(5)\nprint(y)\n```',
      options: [
        {
          text: '`None`',
          correct: false,
        },
        {
          text: '`10`',
          correct: false,
        },
        {
          text: 'Вариант В\n\n```pyout\n10\n10\n```',
          correct: false,
        },
        {
          text: 'Вариант Г\n\n```pyout\n10\nNone\n```',
          correct: true,
        },
      ],
    },
    {
      id: '7.1-8',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ndef greet():\n    return "Hi, " + name\n\nname = "Ann"\nprint(greet())\nname = "Bob"\nprint(greet())\n```',
      options: [
        {
          text: 'Вариант А\n\n```pyout\nHi, Ann\nHi, Bob\n```',
          correct: true,
        },
        {
          text: 'Ошибка `NameError`',
          correct: false,
        },
        {
          text: 'Вариант В\n\n```pyout\nHi, Ann\nHi, Ann\n```',
          correct: false,
        },
        {
          text: 'Вариант Г\n\n```pyout\nHi, Bob\nHi, Bob\n```',
          correct: false,
        },
      ],
    },
    {
      id: '7.1-9',
      kind: 'multi',
      prompt: 'Какие из программ выведут `[1, 2]`? Выберите все верные ответы.',
      options: [
        {
          text: 'Вариант А\n\n```python\ndef f(lst):\n    return lst + [2]\n\ndata = [1]\nf(data)\nprint(data)\n```',
          correct: false,
        },
        {
          text: 'Вариант Б\n\n```python\ndef f(lst):\n    lst.append(2)\n\ndata = [1]\nf(data)\nprint(data)\n```',
          correct: true,
        },
        {
          text: 'Вариант В\n\n```python\ndef f():\n    data.append(2)\n\ndata = [1]\nf()\nprint(data)\n```',
          correct: true,
        },
        {
          text: 'Вариант Г\n\n```python\ndef f(lst):\n    return lst + [2]\n\ndata = [1]\ndata = f(data)\nprint(data)\n```',
          correct: true,
        },
        {
          text: 'Вариант Д\n\n```python\ndef f():\n    data = [1, 2]\n\ndata = [1]\nf()\nprint(data)\n```',
          correct: false,
        },
        {
          text: 'Вариант Е\n\n```python\ndef f(lst):\n    lst = lst + [2]\n\ndata = [1]\nf(data)\nprint(data)\n```',
          correct: false,
        },
      ],
    },
    {
      id: '7.1-10',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef has_odd(nums):\n    for x in nums:\n        if x % 2 != 0:\n            return True\n        else:\n            return False\n\nprint(has_odd([2, 3, 5]))\n```',
      answer: 'False',
    },
    {
      id: '7.1-11',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef f(count):\n    count += 1\n    return count\n\nc = 0\nf(c)\nc = f(c)\nf(c)\nprint(c)\n```',
      answer: '1',
    },
    {
      id: '7.1-12',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef inc():\n    global x\n    x += 1\n    return x\n\nx = 10\ny = inc() + inc()\nprint(x, y)\n```',
      answer: '12 23',
    },
    {
      id: '7.1-13',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nprint(square(4))\n\ndef square(number):\n    return number * number\n```',
      options: [
        {
          text: '`16`',
          correct: false,
        },
        {
          text: '`None`',
          correct: false,
        },
        {
          text: 'ошибку `NameError`',
          correct: true,
        },
        {
          text: 'ошибку `TypeError`',
          correct: false,
        },
      ],
    },
    {
      id: '7.1-14',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ndef rectangle_area(width, height):\n    return width * height\n\nprint(rectangle_area(3))\n```',
      options: [
        {
          text: '`3`',
          correct: false,
        },
        {
          text: '`0`',
          correct: false,
        },
        {
          text: '`None`',
          correct: false,
        },
        {
          text: 'ошибку `TypeError`',
          correct: true,
        },
      ],
    },
    {
      id: '7.1-15',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ndef inc():\n    x += 1\n\nx = 0\ninc()\nprint(x)\n```',
      options: [
        {
          text: '`1`',
          correct: false,
        },
        {
          text: '`0`',
          correct: false,
        },
        {
          text: 'ошибку `UnboundLocalError`',
          correct: true,
        },
        {
          text: 'ошибку `NameError`',
          correct: false,
        },
      ],
    },
    {
      id: '7.1-16',
      kind: 'code',
      prompt:
        '**Стоимость поездки на такси**\\\nСлужба такси считает цену поездки так: 99 рублей за посадку, плюс 25 рублей за каждый километр, плюс 5 рублей за каждую минуту в пути.\n\n**Дополнительная информация**\\\nРеализуйте функцию `taxi_price(km, minutes)`, которая принимает расстояние в километрах и время в минутах (целые числа) и возвращает стоимость поездки.\\\nДля решения следует использовать объявление функции с параметрами и оператор `return`.\n\n**Формат ввода**\\\nДве строки: расстояние в километрах и время в минутах (целые).\n\n**Формат вывода**\\\nОдно целое число: стоимость поездки.',
      tests: [
        {
          input: '12\n25',
          output: '524',
          example: true,
        },
        {
          input: '0\n0',
          output: '99',
          example: false,
        },
        {
          input: '1\n1',
          output: '129',
          example: false,
        },
        {
          input: '40\n65',
          output: '1424',
          example: false,
        },
      ],
    },
    {
      id: '7.1-17',
      kind: 'code',
      prompt:
        '**Слоги в строке стихотворения**\\\nПоэт проверяет ритм стихотворения: в строках одного размера должно быть одинаковое число слогов. В русском языке слогов в строке столько же, сколько гласных букв (`а е ё и о у ы э ю я`, в любом регистре).\n\n**Дополнительная информация**\\\nРеализуйте функцию `count_syllables(line)`, которая принимает строку стихотворения и возвращает число слогов в ней.\\\nДля решения следует использовать функцию с параметром, оператор `return`, метод `lower()` и оператор `in`.\n\n**Формат ввода**\\\nОдна строка стихотворения.\n\n**Формат вывода**\\\nОдно целое число: количество слогов.',
      tests: [
        {
          input: 'Мороз и солнце; день чудесный!',
          output: '9',
          example: true,
        },
        {
          input: 'Я помню чудное мгновенье',
          output: '9',
          example: false,
        },
        {
          input: 'ВЫХОД',
          output: '2',
          example: false,
        },
        {
          input: 'Брр, тсс!',
          output: '0',
          example: false,
        },
        {
          input: 'Ёлка, юла, Эмма, ЯЯ',
          output: '8',
          example: false,
        },
      ],
    },
    {
      id: '7.1-18',
      kind: 'code',
      prompt:
        '**Диапазон цен на маркетплейсе**\\\nНа странице товара маркетплейс показывает, за сколько его продают разные продавцы: «Цены от ... до ...».\n\n**Дополнительная информация**\\\nРеализуйте функцию `price_range(prices)`, которая принимает список цен и возвращает два значения через запятую: самую низкую и самую высокую цену.\\\nДля решения следует использовать возврат нескольких значений из функции, распаковку и функции `min()` и `max()`.\n\n**Формат ввода**\\\nОдна строка: цены через пробел (целые).\n\n**Формат вывода**\\\nСтрока `Цены от <самая низкая> до <самая высокая>`.',
      tests: [
        {
          input: '1290 990 1500 1100',
          output: 'Цены от 990 до 1500',
          example: true,
        },
        {
          input: '500',
          output: 'Цены от 500 до 500',
          example: false,
        },
        {
          input: '7 7 7',
          output: 'Цены от 7 до 7',
          example: false,
        },
        {
          input: '100 99 101',
          output: 'Цены от 99 до 101',
          example: false,
        },
      ],
    },
    {
      id: '7.1-19',
      kind: 'code',
      prompt:
        '**Распродажа**\\\nВ магазине началась распродажа: все цены в каталоге снижаются на одинаковый процент, копейки отбрасываются (новая цена равна целой части от `цена * (100 - процент) / 100`).\n\n**Дополнительная информация**\\\nРеализуйте функцию `apply_discount(prices, percent)`, которая **изменяет переданный список** цен на месте и ничего не возвращает. Программа вызывает функцию и затем печатает тот же самый список.\\\nДля решения следует использовать функцию, которая изменяет переданный список, цикл по индексам и функцию `int()`.\n\n**Формат ввода**\\\nДве строки: цены через пробел (целые) и процент скидки (целое).\n\n**Формат вывода**\\\nНовые цены через пробел.',
      tests: [
        {
          input: '1000 2599 350\n20',
          output: '800 2079 280',
          example: true,
        },
        {
          input: '100 200\n0',
          output: '100 200',
          example: false,
        },
        {
          input: '999\n50',
          output: '499',
          example: false,
        },
        {
          input: '10 20 30\n100',
          output: '0 0 0',
          example: false,
        },
      ],
    },
    {
      id: '7.1-20',
      kind: 'code',
      prompt:
        '**Проверка номера карты**\\\nПеред оплатой сайт проверяет, не ошибся ли покупатель при вводе номера банковской карты. Для этого используется алгоритм Луна:\n1. цифры номера перебираются справа налево;\n2. каждая вторая цифра (вторая, четвёртая, ... считая с конца) удваивается, и если результат больше 9, из него вычитается 9;\n3. все полученные цифры складываются;\n4. номер корректный, если сумма делится на 10.\n\n**Дополнительная информация**\\\nРеализуйте функцию `luhn_ok(number)`, которая принимает номер карты строкой из цифр (без пробелов) и возвращает `True`, если номер корректный, и `False` иначе.\\\nДля решения следует использовать функцию, которая возвращает `True` или `False`, метод `replace()`, срезы и функцию `int()`.\n\n**Формат ввода**\\\nОдна строка: номер карты (группы цифр могут быть разделены пробелами, их нужно убрать).\n\n**Формат вывода**\\\n`Номер корректный` или `Ошибка в номере`.',
      tests: [
        {
          input: '4561 2612 1234 5467',
          output: 'Номер корректный',
          example: true,
        },
        {
          input: '4561 2612 1234 5464',
          output: 'Ошибка в номере',
          example: false,
        },
        {
          input: '0000 0000 0000 0000',
          output: 'Номер корректный',
          example: false,
        },
        {
          input: '79927398713',
          output: 'Номер корректный',
          example: false,
        },
        {
          input: '79927398710',
          output: 'Ошибка в номере',
          example: false,
        },
        {
          input: '2200 7001 2345 6789',
          output: 'Ошибка в номере',
          example: false,
        },
      ],
    },
    {
      id: '7.1-21',
      kind: 'code',
      prompt:
        '**Длительность занятия**\\\nВ расписании время начала и конца занятия записано в формате `ЧЧ:ММ`. Нужно посчитать, сколько минут длится занятие. Занятие начинается и заканчивается в один день.\n\n**Дополнительная информация**\\\nРеализуйте функцию `to_minutes(time)`, которая принимает время строкой `ЧЧ:ММ` и возвращает, сколько минут прошло с начала суток.\\\nДля решения следует использовать собственную функцию с оператором `return`, метод `split()` и функцию `int()`.\n\n**Формат ввода**\\\nДве строки: время начала и время конца в формате `ЧЧ:ММ`.\n\n**Формат вывода**\\\nОдна строка: `Длительность: <минут> мин`.',
      tests: [
        {
          input: '08:30\n10:05',
          output: 'Длительность: 95 мин',
          example: true,
        },
        {
          input: '00:00\n23:59',
          output: 'Длительность: 1439 мин',
          example: false,
        },
        {
          input: '12:00\n12:00',
          output: 'Длительность: 0 мин',
          example: false,
        },
        {
          input: '09:45\n10:15',
          output: 'Длительность: 30 мин',
          example: false,
        },
      ],
    },
  ],
  '7.2': [
    {
      id: '7.2-1',
      kind: 'single',
      prompt: 'Что такое позиционная передача аргументов?',
      options: [
        {
          text: 'Значения распределяются по параметрам в зависимости от их типа',
          correct: false,
        },
        {
          text: 'Значения передаются с указанием имени параметра, порядок при этом не важен',
          correct: false,
        },
        {
          text: 'Значения передаются в параметры в порядке, обратном записи в определении функции',
          correct: false,
        },
        {
          text: 'Значения перечисляются при вызове и попадают в параметры строго в том порядке, в котором параметры заданы в определении',
          correct: true,
        },
      ],
    },
    {
      id: '7.2-2',
      kind: 'single',
      prompt: 'Когда Python присваивает аргументу значение по умолчанию?',
      options: [
        {
          text: 'При первом вызове, в котором этот аргумент не передан',
          correct: false,
        },
        {
          text: 'Один раз, в момент объявления функции',
          correct: true,
        },
        {
          text: 'Каждый раз, когда в функции выполняется `return`',
          correct: false,
        },
        {
          text: 'При каждом вызове, в котором этот аргумент не передан',
          correct: false,
        },
      ],
    },
    {
      id: '7.2-3',
      kind: 'single',
      prompt: 'Чем опасен список в роли значения по умолчанию (`items=[]`)?',
      options: [
        {
          text: 'Его нельзя изменять внутри функции, можно только читать',
          correct: false,
        },
        {
          text: 'Он сохраняется между вызовами, и изменения из прошлых вызовов попадают в следующие',
          correct: true,
        },
        {
          text: 'Python не разрешает списки как значения по умолчанию и выдаёт ошибку',
          correct: false,
        },
        {
          text: 'Он создаётся заново при каждом вызове, поэтому добавленные элементы теряются',
          correct: false,
        },
      ],
    },
    {
      id: '7.2-4',
      kind: 'single',
      prompt: 'Что дают именованные аргументы?',
      options: [
        {
          text: 'Значение по умолчанию заменяется навсегда, для всех следующих вызовов',
          correct: false,
        },
        {
          text: 'Можно не соблюдать порядок параметров из определения, а вызов становится понятнее',
          correct: true,
        },
        {
          text: 'Аргумент становится обязательным, и его нельзя пропустить',
          correct: false,
        },
        {
          text: 'Можно передать аргумент, которого нет в определении функции',
          correct: false,
        },
      ],
    },
    {
      id: '7.2-5',
      kind: 'multi',
      prompt:
        'Есть функция `def final_price(price, discount=1)`. Какие вызовы записаны правильно? Выберите все верные ответы.',
      options: [
        {
          text: '`final_price(price=1000, 5)`',
          correct: false,
        },
        {
          text: '`final_price(1000, 5)`',
          correct: true,
        },
        {
          text: '`final_price(discount=5, 1000)`',
          correct: false,
        },
        {
          text: '`final_price(1000)`',
          correct: true,
        },
        {
          text: '`final_price(discount=5, price=1000)`',
          correct: true,
        },
        {
          text: '`final_price(1000, discount=5)`',
          correct: true,
        },
      ],
    },
    {
      id: '7.2-6',
      kind: 'input',
      prompt:
        'Что принято указывать значением по умолчанию вместо пустого списка `[]`, чтобы список не сохранялся между вызовами? Впишите значение.',
      answer: 'None',
    },
    {
      id: '7.2-7',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ndef add_value(x, items=[]):\n    items.append(x)\n    return items\n\nprint(add_value(5))\nprint(add_value(7, [1]))\nprint(add_value(9))\n```',
      options: [
        {
          text: 'Вариант А\n\n```pyout\n[5]\n[1, 7]\n[9]\n```',
          correct: false,
        },
        {
          text: 'Вариант Б\n\n```pyout\n[5]\n[5, 1, 7]\n[5, 1, 7, 9]\n```',
          correct: false,
        },
        {
          text: 'Вариант В\n\n```pyout\n[5]\n[1, 7]\n[5, 9]\n```',
          correct: true,
        },
        {
          text: 'Вариант Г\n\n```pyout\n[5]\n[1, 7]\n[5, 7, 9]\n```',
          correct: false,
        },
      ],
    },
    {
      id: '7.2-8',
      kind: 'multi',
      prompt: 'Какие из программ выведут `[1]`? Выберите все верные ответы.',
      options: [
        {
          text: 'Вариант А\n\n```python\ndef add(x, lst=[]):\n    lst.append(x)\n    return lst\n\nprint(add(1, [5]))\n```',
          correct: false,
        },
        {
          text: 'Вариант Б\n\n```python\ndef add(x, lst=[]):\n    lst = lst + [x]\n    return lst\n\nadd(5)\nprint(add(1))\n```',
          correct: true,
        },
        {
          text: 'Вариант В\n\n```python\ndef add(x, lst=[]):\n    lst.append(x)\n    return lst\n\nadd(5, [])\nprint(add(1))\n```',
          correct: true,
        },
        {
          text: 'Вариант Г\n\n```python\ndef add(x, lst=[]):\n    lst.append(x)\n    return lst\n\nadd(5)\nprint(add(1))\n```',
          correct: false,
        },
        {
          text: 'Вариант Д\n\n```python\ndef add(x, lst=None):\n    if lst is None:\n        lst = []\n    lst.append(x)\n    return lst\n\nadd(5)\nprint(add(1))\n```',
          correct: true,
        },
      ],
    },
    {
      id: '7.2-9',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef power(x, n=2):\n    return x ** n\n\nprint(power(3), power(2, 3), power(n=1, x=5))\n```',
      answer: '9 8 5',
    },
    {
      id: '7.2-10',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef info(name, age=18, city="Москва"):\n    return name + " " + str(age) + " " + city\n\nprint(info("Оля", "Казань"))\n```',
      answer: 'Оля Казань Москва',
    },
    {
      id: '7.2-11',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\nrate = 5\n\ndef final_price(price, discount=rate):\n    return price - price * discount / 100\n\nrate = 10\nprint(final_price(100))\n```',
      answer: '95.0',
    },
    {
      id: '7.2-12',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef add_value(x, items=None):\n    if items is None:\n        items = []\n    items.append(x)\n    return items\n\nnums = [0]\nadd_value(1, nums)\nadd_value(2)\nprint(add_value(3, nums))\n```',
      answer: '[0, 1, 3]',
    },
    {
      id: '7.2-13',
      kind: 'multi',
      prompt: 'Какие объявления функций записаны без ошибки? Выберите все верные ответы.',
      options: [
        {
          text: '`def f(a, b=1):`',
          correct: true,
        },
        {
          text: '`def f(a=1, b):`',
          correct: false,
        },
        {
          text: '`def f(a=1, b=2):`',
          correct: true,
        },
        {
          text: '`def f(a, b, c=0):`',
          correct: true,
        },
        {
          text: '`def f(a=0, b, c=0):`',
          correct: false,
        },
      ],
    },
    {
      id: '7.2-14',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ndef rectangle_area(width, height):\n    return width * height\n\nprint(rectangle_area(width=2, heigth=3))\n```',
      options: [
        {
          text: '`6`',
          correct: false,
        },
        {
          text: '`None`',
          correct: false,
        },
        {
          text: '`2`',
          correct: false,
        },
        {
          text: 'ошибку `TypeError`',
          correct: true,
        },
      ],
    },
    {
      id: '7.2-15',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\ndef divide(a, b):\n    return a // b\n\nprint(divide(2, 10), divide(b=2, a=10))\n```',
      answer: '0 5',
    },
    {
      id: '7.2-16',
      kind: 'code',
      prompt:
        '**Цена со скидкой**\\\nКассовая программа считает цену товара со скидкой в процентах (копейки отбрасываются). Скидка бывает не всегда: если её не передали, товар продаётся по полной цене.\n\n**Дополнительная информация**\\\nРеализуйте функцию `final_price(price, discount=0)`, которая возвращает целую часть от `price * (100 - discount) / 100`. Если во вводе только цена, вызовите функцию с одним аргументом, если цена и скидка, то с двумя.\\\nДля решения следует использовать значение параметра по умолчанию, метод `split()` и функции `len()` и `int()`.\n\n**Формат ввода**\\\nОдна строка: цена или цена и скидка через пробел (целые).\n\n**Формат вывода**\\\nОдно целое число: цена к оплате.',
      tests: [
        {
          input: '1000 15',
          output: '850',
          example: true,
        },
        {
          input: '1000',
          output: '1000',
          example: false,
        },
        {
          input: '999 10',
          output: '899',
          example: false,
        },
        {
          input: '50 100',
          output: '0',
          example: false,
        },
        {
          input: '1',
          output: '1',
          example: false,
        },
      ],
    },
    {
      id: '7.2-17',
      kind: 'code',
      prompt:
        '**Красивый номер телефона**\\\nCRM-система хранит номера телефонов как 10 цифр без кода страны, а в карточке клиента показывает их в виде `+7 (912) 345-67-89`. Почти все клиенты из России, поэтому код страны по умолчанию `+7`, но иногда его указывают явно.\n\n**Дополнительная информация**\\\nРеализуйте функцию `format_phone(digits, country="+7")`, которая принимает строку из 10 цифр и код страны и возвращает номер в виде `<код> (XXX) XXX-XX-XX`.\\\nЕсли вместо кода страны во вводе стоит `-`, вызовите функцию без второго аргумента, иначе передайте код именованным аргументом `country=`.\\\nДля решения следует использовать значение параметра по умолчанию, именованный аргумент и срезы.\n\n**Формат ввода**\\\nДве строки: 10 цифр номера и код страны (или `-`, если код не указан).\n\n**Формат вывода**\\\nНомер в виде `<код> (XXX) XXX-XX-XX`.',
      tests: [
        {
          input: '9123456789\n-',
          output: '+7 (912) 345-67-89',
          example: true,
        },
        {
          input: '7012345678\n+375',
          output: '+375 (701) 234-56-78',
          example: false,
        },
        {
          input: '0000000000\n-',
          output: '+7 (000) 000-00-00',
          example: false,
        },
        {
          input: '5551234567\n+1',
          output: '+1 (555) 123-45-67',
          example: false,
        },
      ],
    },
    {
      id: '7.2-18',
      kind: 'code',
      prompt:
        '**Списки задач сотрудников**\\\nПланировщик заводит каждому сотруднику свой список задач. Функция `add_task(task, tasks)` добавляет задачу в список и возвращает этот список. Если список не передан, функция должна создать **новый пустой** список и добавить задачу в него.\n\n**Дополнительная информация**\\\nРеализуйте функцию `add_task(task, tasks=None)`.\\\nДля каждого сотрудника создайте список вызовом `add_task(первая_задача)` без второго аргумента, а остальные задачи добавляйте вызовом `add_task(задача, tasks)`.\\\nДля решения следует использовать значение по умолчанию `None`, оператор `is`, метод `append()` и метод `join()`.\n\n**Формат ввода**\\\nВ первой строке число сотрудников `n`, затем `n` строк: задачи сотрудника через пробел (каждая задача одним словом).\n\n**Формат вывода**\\\n`n` строк вида `Сотрудник <номер>: <задачи через запятую и пробел>`, сотрудники нумеруются с 1.',
      tests: [
        {
          input: '2\nотчёт звонок\nвстреча',
          output: 'Сотрудник 1: отчёт, звонок\nСотрудник 2: встреча',
          example: true,
        },
        {
          input: '1\nпочта',
          output: 'Сотрудник 1: почта',
          example: false,
        },
        {
          input: '3\na b c\nd\ne f',
          output: 'Сотрудник 1: a, b, c\nСотрудник 2: d\nСотрудник 3: e, f',
          example: false,
        },
      ],
    },
    {
      id: '7.2-19',
      kind: 'code',
      prompt:
        '**Стоимость доставки**\\\nКурьерская служба считает стоимость доставки посылки:\n- базовая цена 300 рублей плюс 50 рублей за каждый килограмм;\n- за хрупкую посылку доплата 200 рублей;\n- срочная доставка удваивает итоговую цену (с учётом доплаты за хрупкость).\n\n**Дополнительная информация**\\\nРеализуйте функцию `delivery_cost(weight, express=False, fragile=False)`. При вызове передайте `fragile` и `express` именованными аргументами.\\\nДля решения следует использовать значения параметров по умолчанию, именованные аргументы и оператор `in`.\n\n**Формат ввода**\\\nДве строки: вес в килограммах (целое) и опции через пробел: `хрупкое`, `срочно`, обе или `-`, если опций нет.\n\n**Формат вывода**\\\nОдно целое число: стоимость доставки.',
      tests: [
        {
          input: '4\nхрупкое срочно',
          output: '1400',
          example: true,
        },
        {
          input: '4\n-',
          output: '500',
          example: false,
        },
        {
          input: '4\nсрочно',
          output: '1000',
          example: false,
        },
        {
          input: '0\nхрупкое',
          output: '500',
          example: false,
        },
        {
          input: '10\nсрочно хрупкое',
          output: '2000',
          example: false,
        },
      ],
    },
  ],
  '7.3': [
    {
      id: '7.3-1',
      kind: 'multi',
      prompt:
        'Что, судя по параграфу, можно делать с функцией в Python? Выберите все верные ответы.',
      options: [
        {
          text: 'Сложить две функции через `+` и получить функцию, которая выполняет обе',
          correct: false,
        },
        {
          text: 'Вернуть её из другой функции через `return`',
          correct: true,
        },
        {
          text: 'Присвоить её переменной и вызывать через эту переменную',
          correct: true,
        },
        {
          text: 'Передать её в другую функцию как аргумент',
          correct: true,
        },
        {
          text: 'Вызвать её, написав имя без скобок: `say_hello`',
          correct: false,
        },
      ],
    },
    {
      id: '7.3-2',
      kind: 'single',
      prompt: 'Чем отличается `message = say_hello` от `message = say_hello()`?',
      options: [
        {
          text: 'Обе записи вызывают функцию, но вторая дополнительно сохраняет её в переменную',
          correct: false,
        },
        {
          text: 'Первая запись вызывает функцию, а вторая ошибочна: скобки после имени при присваивании не ставят',
          correct: false,
        },
        {
          text: 'Разницы нет, скобки при присваивании необязательны',
          correct: false,
        },
        {
          text: 'Первая запись связывает переменную с самой функцией, не вызывая её; вторая вызывает функцию и сохраняет результат',
          correct: true,
        },
      ],
    },
    {
      id: '7.3-3',
      kind: 'single',
      prompt:
        'Что известно о параметре `operation` в момент определения `do_operation(a, b, operation)`?',
      options: [
        {
          text: 'Что это строка с названием операции, по которой функция выберет действие',
          correct: false,
        },
        {
          text: 'Только то, что это функция, которая принимает два параметра и возвращает результат; какая именно, станет ясно при вызове',
          correct: true,
        },
        {
          text: 'Что это число, результат операции над `a` и `b`, посчитанный заранее',
          correct: false,
        },
        {
          text: 'Что это функция `add` или `multiply`: другие функции передать нельзя',
          correct: false,
        },
      ],
    },
    {
      id: '7.3-4',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ndef apply(func, items):\n    result = []\n    for x in items:\n        result.append(func(x))\n    return result\n\nprint(apply(len, ["аб", "в", "где"]))\n```',
      options: [
        {
          text: '`[2, 1, 3]`',
          correct: true,
        },
        {
          text: "`['аб', 'в', 'где']`",
          correct: false,
        },
        {
          text: '`3`',
          correct: false,
        },
        {
          text: 'ошибку: `len` нельзя передать без скобок',
          correct: false,
        },
      ],
    },
    {
      id: '7.3-5',
      kind: 'single',
      prompt:
        'После `operation = select_operation(1)` что хранится в `operation`, если при `choice == 1` функция возвращает `add`?',
      options: [
        {
          text: 'Результат сложения, посчитанный внутри `select_operation`',
          correct: false,
        },
        {
          text: 'Число 1, которое передали в `select_operation`',
          correct: false,
        },
        {
          text: 'Сама функция `add`, и вызов `operation(10, 6)` равнозначен `add(10, 6)`',
          correct: true,
        },
        {
          text: 'Строка `"add"` с названием выбранной операции',
          correct: false,
        },
      ],
    },
    {
      id: '7.3-6',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ndef hi():\n    print("Hi")\n    return "done"\n\nm = hi\nprint("start")\nm()\n```',
      options: [
        {
          text: 'Вариант А\n\n```pyout\nHi\nstart\nHi\n```',
          correct: false,
        },
        {
          text: 'Вариант Б\n\n```pyout\nstart\nHi\ndone\n```',
          correct: false,
        },
        {
          text: 'Вариант В\n\n```pyout\nstart\nHi\n```',
          correct: true,
        },
        {
          text: '`start`',
          correct: false,
        },
      ],
    },
    {
      id: '7.3-7',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ndef hi():\n    print("Hi")\n    return "done"\n\nm = hi()\nprint(m)\n```',
      options: [
        {
          text: '`done`',
          correct: false,
        },
        {
          text: 'Вариант Б\n\n```pyout\nHi\ndone\n```',
          correct: true,
        },
        {
          text: '`Hi`',
          correct: false,
        },
        {
          text: 'Вариант Г\n\n```pyout\nHi\nHi\ndone\n```',
          correct: false,
        },
      ],
    },
    {
      id: '7.3-8',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ndef do_operation(a, b, operation):\n    result = operation(a, b)\n    print("result = " + str(result))\n\ndef add(a, b):\n    return a + b\n\ndo_operation(5, 4, add(5, 4))\n```',
      options: [
        {
          text: '`result = 9`',
          correct: false,
        },
        {
          text: 'Ошибка `TypeError`',
          correct: true,
        },
        {
          text: '`result = 18`',
          correct: false,
        },
        {
          text: '`9`',
          correct: false,
        },
      ],
    },
    {
      id: '7.3-9',
      kind: 'multi',
      prompt: 'Какие из программ выведут `12`? Выберите все верные ответы.',
      options: [
        {
          text: 'Вариант А\n\n```python\ndef mul(a, b):\n    return a * b\n\nop = mul(3, 4)\nprint(op(3, 4))\n```',
          correct: false,
        },
        {
          text: 'Вариант Б\n\n```python\ndef mul(a, b):\n    return a * b\n\ndef apply(f):\n    return f(3, 4)\n\nprint(apply(mul(3, 4)))\n```',
          correct: false,
        },
        {
          text: 'Вариант В\n\n```python\ndef mul(a, b):\n    return a * b\n\nop = mul(3, 4)\nprint(op)\n```',
          correct: true,
        },
        {
          text: 'Вариант Г\n\n```python\ndef mul(a, b):\n    print(a * b)\n\nop = mul\nprint(op(3, 4))\n```',
          correct: false,
        },
        {
          text: 'Вариант Д\n\n```python\ndef mul(a, b):\n    return a * b\n\nop = mul\nprint(op(3, 4))\n```',
          correct: true,
        },
        {
          text: 'Вариант Е\n\n```python\ndef mul(a, b):\n    return a * b\n\ndef apply(f):\n    return f(3, 4)\n\nprint(apply(mul))\n```',
          correct: true,
        },
      ],
    },
    {
      id: '7.3-10',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef add(a, b):\n    return a + b\n\ndef multiply(a, b):\n    return a * b\n\noperation = add\nresult = operation(2, 3)\noperation = multiply\nprint(result, operation(2, 3))\n```',
      answer: '5 6',
    },
    {
      id: '7.3-11',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef add(a, b):\n    return a + b\n\ndef subtract(a, b):\n    return a - b\n\ndef multiply(a, b):\n    return a * b\n\ndef select_operation(choice):\n    if choice == 1:\n        return add\n    elif choice == 2:\n        return subtract\n    else:\n        return multiply\n\noperation = select_operation(0)\nprint(operation(10, 6))\n```',
      answer: '60',
    },
    {
      id: '7.3-12',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef twice(f, x):\n    return f(f(x))\n\ndef inc(x):\n    return x + 3\n\nprint(twice(inc, 1))\n```',
      answer: '7',
    },
    {
      id: '7.3-13',
      kind: 'single',
      prompt: 'Что выведет программа?\n\n```python\ndef five():\n    return 5\n\nprint(five)\n```',
      options: [
        {
          text: '`5`',
          correct: false,
        },
        {
          text: '`None`',
          correct: false,
        },
        {
          text: 'описание функции вида `<function five at 0x...>`',
          correct: true,
        },
        {
          text: 'ошибку `TypeError`',
          correct: false,
        },
      ],
    },
    {
      id: '7.3-14',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\ndef add(a, b):\n    return a + b\n\ndef pick():\n    return add\n\nprint(pick()(2, 3))\n```',
      answer: '5',
    },
    {
      id: '7.3-15',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\ndef shout(text):\n    return text.upper() + "!"\n\nspeak = shout\nprint(speak("hi"))\n```',
      answer: 'HI!',
    },
    {
      id: '7.3-16',
      kind: 'code',
      prompt:
        '**Калькулятор для склада**\\\nКладовщику нужен простой калькулятор: он вводит выражение вида `120 * 4`, а программа выбирает нужную операцию.\n\n**Дополнительная информация**\\\nРеализуйте четыре функции `add(a, b)`, `subtract(a, b)`, `multiply(a, b)`, `divide(a, b)` (деление целочисленное, `//`) и функцию `select_operation(sign)`, которая по знаку `+`, `-`, `*` или `/` **возвращает одну из этих функций** (не результат вычисления, а саму функцию).\\\nПрограмма получает функцию от `select_operation` по знаку и вызывает её с двумя числами.\\\nДля решения следует использовать функцию как результат функции, метод `split()` и функцию `int()`.\n\n**Формат ввода**\\\nОдна строка: выражение `<число> <знак> <число>`, части разделены пробелами (числа целые).\n\n**Формат вывода**\\\nОдно целое число: результат.',
      tests: [
        {
          input: '120 * 4',
          output: '480',
          example: true,
        },
        {
          input: '7 + 8',
          output: '15',
          example: false,
        },
        {
          input: '10 - 25',
          output: '-15',
          example: false,
        },
        {
          input: '100 / 7',
          output: '14',
          example: false,
        },
        {
          input: '0 * 5',
          output: '0',
          example: false,
        },
      ],
    },
    {
      id: '7.3-17',
      kind: 'code',
      prompt:
        '**Отчёт классного руководителя**\\\nКлассному руководителю нужно считать в журнале разные виды оценок. Чтобы не писать отдельный цикл на каждый вид, сделаем одну общую функцию подсчёта, которой передаётся правило проверки.\n\n**Дополнительная информация**\\\nРеализуйте:\n- функцию `count_if(marks, check)`, которая возвращает, для скольких оценок из списка `marks` функция `check` вернула `True`;\n- функции-проверки `is_excellent(mark)` (оценка равна 5) и `is_failing(mark)` (оценка равна 2).\n\nДля решения следует использовать функцию как аргумент другой функции и списочное выражение.\n\n**Формат ввода**\\\nОдна строка: оценки через пробел.\n\n**Формат вывода**\\\nДве строки: `Пятёрок: <число>` и `Двоек: <число>`.',
      tests: [
        {
          input: '5 4 2 5 3 5 2',
          output: 'Пятёрок: 3\nДвоек: 2',
          example: true,
        },
        {
          input: '3 3 4',
          output: 'Пятёрок: 0\nДвоек: 0',
          example: false,
        },
        {
          input: '5',
          output: 'Пятёрок: 1\nДвоек: 0',
          example: false,
        },
        {
          input: '2 2 2 5',
          output: 'Пятёрок: 1\nДвоек: 3',
          example: false,
        },
      ],
    },
    {
      id: '7.3-18',
      kind: 'code',
      prompt:
        '**Стратегии скидок**\\\nИнтернет-магазин считает сумму корзины по-разному в зависимости от акции. Каждая акция это функция, которая получает цену одного товара и возвращает цену со скидкой:\n- `no_discount(price)`: без скидки;\n- `black_friday(price)`: скидка 30%, копейки отбрасываются (целая часть от `price * 70 / 100`);\n- `vip(price)`: товары дороже 1000 рублей дешевле на 100 рублей, остальные без скидки.\n\n**Дополнительная информация**\\\nРеализуйте эти три функции и функцию `checkout(prices, strategy)`, которая применяет функцию `strategy` к каждой цене и возвращает итоговую сумму.\\\nДля решения следует использовать функцию как аргумент другой функции и функцию `int()`.\n\n**Формат ввода**\\\nДве строки: цены товаров через пробел (целые) и название акции: `none`, `black_friday` или `vip`.\n\n**Формат вывода**\\\nОдно целое число: сумма корзины.',
      tests: [
        {
          input: '1500 300 999 2000\nvip',
          output: '4599',
          example: true,
        },
        {
          input: '1500 300 999 2000\nblack_friday',
          output: '3359',
          example: false,
        },
        {
          input: '1500 300 999 2000\nnone',
          output: '4799',
          example: false,
        },
        {
          input: '1001 1000\nvip',
          output: '1901',
          example: false,
        },
        {
          input: '15\nblack_friday',
          output: '10',
          example: false,
        },
      ],
    },
  ],
  '7.4': [
    {
      id: '7.4-1',
      kind: 'single',
      prompt: 'Какую функцию нужно передать в `filter()` в качестве критерия?',
      options: [
        {
          text: 'Функцию, которая возвращает логическое значение `True` или `False`',
          correct: true,
        },
        {
          text: 'Функцию, которая возвращает новое значение для каждого элемента',
          correct: false,
        },
        {
          text: 'Функцию, которая возвращает номер подходящего элемента',
          correct: false,
        },
        {
          text: 'Функцию, которая возвращает готовый список отобранных элементов',
          correct: false,
        },
      ],
    },
    {
      id: '7.4-2',
      kind: 'single',
      prompt: 'Что делает `map()`?',
      options: [
        {
          text: 'Применяет функцию к каждому элементу и сразу возвращает список результатов',
          correct: false,
        },
        {
          text: 'Отбирает элементы, для которых функция вернула `True`',
          correct: false,
        },
        {
          text: 'Применяет функцию к первому элементу и возвращает результат',
          correct: false,
        },
        {
          text: 'Применяет функцию к каждому элементу и возвращает особый объект с результатами, который можно перебрать или превратить в список',
          correct: true,
        },
      ],
    },
    {
      id: '7.4-3',
      kind: 'single',
      prompt: 'Когда в `filter()` можно передать встроенный метод, например `str.isalpha`?',
      options: [
        {
          text: 'Всегда: `filter()` принимает только встроенные методы, свои функции туда не подходят',
          correct: false,
        },
        {
          text: 'Когда он принимает элементы нужного типа и возвращает логическое значение',
          correct: true,
        },
        {
          text: 'Только когда в программе нет своих функций с тем же именем',
          correct: false,
        },
        {
          text: 'Когда метод вызван со скобками: `filter(str.isalpha(), ...)`',
          correct: false,
        },
      ],
    },
    {
      id: '7.4-4',
      kind: 'single',
      prompt:
        'В каком порядке выполняет действия строка `numbers = list(map(int, input().split()))`?',
      options: [
        {
          text: 'Считывает строку, разбивает по пробелам, превращает каждую часть в `int`, собирает в список',
          correct: true,
        },
        {
          text: 'Разбивает по пробелам, считывает строку, собирает в список, превращает его в `int`',
          correct: false,
        },
        {
          text: 'Считывает строку, собирает в список, превращает список в `int`, разбивает по пробелам',
          correct: false,
        },
        {
          text: 'Считывает строку, превращает её в `int`, разбивает по пробелам, собирает в список',
          correct: false,
        },
      ],
    },
    {
      id: '7.4-5',
      kind: 'multi',
      prompt: 'Какие утверждения о `filter()` и `map()` верны? Выберите все верные ответы.',
      options: [
        {
          text: 'В обе можно передать подходящий встроенный метод, например `str.isalpha` или `str.lower`',
          correct: true,
        },
        {
          text: 'Функцию в них передают со скобками: `map(square(), data)`',
          correct: false,
        },
        {
          text: 'Обе принимают функцию первым аргументом, а коллекцию вторым',
          correct: true,
        },
        {
          text: '`filter()` возвращает список, а `map()` особый объект',
          correct: false,
        },
        {
          text: '`map()` оставляет только те элементы, для которых функция вернула `True`',
          correct: false,
        },
        {
          text: 'Обе возвращают не список, а особый объект, по которому можно пройти только один раз',
          correct: true,
        },
      ],
    },
    {
      id: '7.4-6',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nresult = filter(str.isalpha, "Py3.10!")\nprint(list(result))\n```',
      options: [
        {
          text: "`['P', 'y', '3', '1', '0']`",
          correct: false,
        },
        {
          text: "`['3', '.', '1', '0', '!']`",
          correct: false,
        },
        {
          text: "`['P', 'y']`",
          correct: true,
        },
        {
          text: "`'Py'`",
          correct: false,
        },
      ],
    },
    {
      id: '7.4-7',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nresult = map(str.lower, "AbC")\nprint(list(result))\n```',
      options: [
        {
          text: "`'abc'`",
          correct: false,
        },
        {
          text: "`['abc']`",
          correct: false,
        },
        {
          text: "`['a', 'b', 'c']`",
          correct: true,
        },
        {
          text: "`['A', 'b', 'C']`",
          correct: false,
        },
      ],
    },
    {
      id: '7.4-8',
      kind: 'multi',
      prompt: 'Какие из программ выведут `[2, 4]`? Выберите все верные ответы.',
      options: [
        {
          text: 'Вариант А\n\n```python\nprint(list(map(int, "2 4".split())))\n```',
          correct: true,
        },
        {
          text: 'Вариант Б\n\n```python\ndef even(x):\n    return x % 2 == 0\n\nprint(list(map(even, [1, 2, 3, 4])))\n```',
          correct: false,
        },
        {
          text: 'Вариант В\n\n```python\nprint(list(map(int, "2 4")))\n```',
          correct: false,
        },
        {
          text: 'Вариант Г\n\n```python\nprint(list(map(int, "24")))\n```',
          correct: true,
        },
        {
          text: 'Вариант Д\n\n```python\ndef even(x):\n    return x % 2 == 0\n\nprint(list(filter(even, [1, 2, 3, 4])))\n```',
          correct: true,
        },
      ],
    },
    {
      id: '7.4-9',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef only_pos(x):\n    return x > 0\n\nprint(list(filter(only_pos, [0, -3, 4, 0, 2])))\n```',
      answer: '[4, 2]',
    },
    {
      id: '7.4-10',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef only_pos(x):\n    return x > 0\n\nprint(list(map(only_pos, [-1, 5, 0])))\n```',
      answer: '[False, True, False]',
    },
    {
      id: '7.4-11',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef square(x):\n    return x ** 2\n\nprint(list(map(square, range(4))))\n```',
      answer: '[0, 1, 4, 9]',
    },
    {
      id: '7.4-12',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\nnums = list(map(int, input().split()))\nprint(nums[1] + nums[2])\n```\n\n```pyin\n10 20 30\n```',
      answer: '50',
    },
    {
      id: '7.4-13',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nresult = map(int, ["1", "2"])\nprint(result)\n```',
      options: [
        {
          text: '`[1, 2]`',
          correct: false,
        },
        {
          text: "`['1', '2']`",
          correct: false,
        },
        {
          text: 'описание объекта вида `<map object at 0x...>`',
          correct: true,
        },
        {
          text: '`1 2`',
          correct: false,
        },
      ],
    },
    {
      id: '7.4-14',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\nresult = filter(str.isalpha, "a1b2")\nfirst = list(result)\nsecond = list(result)\nprint(len(first), len(second))\n```',
      answer: '2 0',
    },
    {
      id: '7.4-15',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nprint(list(map(len, filter(str.isalpha, ["ab", "c3", "def"]))))\n```',
      options: [
        {
          text: '`[2, 2, 3]`',
          correct: false,
        },
        {
          text: '`[2, 3]`',
          correct: true,
        },
        {
          text: "`['ab', 'def']`",
          correct: false,
        },
        {
          text: '`[True, False, True]`',
          correct: false,
        },
      ],
    },
    {
      id: '7.4-16',
      kind: 'code',
      prompt:
        '**Номер телефона для базы**\\\nКлиенты вводят телефон как угодно: `+7 (912) 345-67-89`, `8-912-345-67-89`, `89123456789`. Для базы данных нужен единый вид: только цифры, и номер должен начинаться с `7` (ведущую `8` заменяем на `7`).\n\n**Дополнительная информация**\\\nРеализуйте функцию `is_digit(ch)`, которая возвращает `True`, если символ является цифрой (сравнивайте с строкой `"0123456789"`), и функцию `clean_phone(phone)`, которая с помощью `filter()` и `is_digit` оставляет в номере только цифры, заменяет ведущую `8` на `7` и возвращает результат.\\\nДля решения следует использовать функцию `filter()`, метод `join()` и срезы.\n\n**Формат ввода**\\\nОдна строка: номер телефона в произвольном виде. Гарантируется, что в номере 11 цифр и первая из них `7` или `8`.\n\n**Формат вывода**\\\n11 цифр номера, первая `7`.',
      tests: [
        {
          input: '+7 (912) 345-67-89',
          output: '79123456789',
          example: true,
        },
        {
          input: '8-912-345-67-89',
          output: '79123456789',
          example: false,
        },
        {
          input: '89123456789',
          output: '79123456789',
          example: false,
        },
        {
          input: '7 800 555 35 35',
          output: '78005553535',
          example: false,
        },
        {
          input: '8(495)000 00 00',
          output: '74950000000',
          example: false,
        },
      ],
    },
    {
      id: '7.4-17',
      kind: 'code',
      prompt:
        '**Теги к фотографии**\\\nФотохостинг разрешает пользователям добавлять к фото теги, но хранит их в чистом виде:\n- все теги переводятся в нижний регистр;\n- теги, в которых есть что-то кроме букв (цифры, символы), отбрасываются;\n- повторы удаляются, остаётся первое появление.\n\n**Дополнительная информация**\\\nРеализуйте функцию `normalize_tags(tags)`, которая принимает список тегов и возвращает список чистых тегов в порядке первого появления.\\\nДля решения следует использовать функции `map()` и `filter()` и оператор `not in`.\n\n**Формат ввода**\\\nОдна строка: теги через пробел.\n\n**Формат вывода**\\\nЧистые теги через пробел, перед каждым знак `#`.',
      tests: [
        {
          input: 'Море ЗАКАТ море2026 закат Лето #отпуск лето',
          output: '#море #закат #лето',
          example: true,
        },
        {
          input: 'cat Cat CAT',
          output: '#cat',
          example: false,
        },
        {
          input: '123 #$% ok',
          output: '#ok',
          example: false,
        },
        {
          input: 'Python питон PYTHON',
          output: '#python #питон',
          example: false,
        },
      ],
    },
    {
      id: '7.4-18',
      kind: 'code',
      prompt:
        '**Покупки за границей**\\\nТурист смотрит цены в магазине за границей в долларах. Курс (сколько рублей за доллар) и бюджет на одну покупку в рублях он знает. Ему нужны цены в рублях только тех товаров, которые укладываются в бюджет.\n\n**Дополнительная информация**\\\nКурс и бюджет сохраните в глобальные переменные `rate` и `budget`. Реализуйте:\n- функцию `to_rub(price)`, которая переводит цену в рубли, умножая на `rate`;\n- функцию `fits(price)`, которая возвращает `True`, если цена в рублях не больше `budget`;\n- функцию `affordable(prices)`, которая с помощью `map()` и `to_rub` переводит все цены в рубли, с помощью `filter()` и `fits` оставляет подходящие и возвращает список.\n\nДля решения следует использовать глобальные переменные, функции `map()`, `filter()` и `list()` и метод `join()`.\n\n**Формат ввода**\\\nТри строки: курс (целое), бюджет в рублях (целое) и цены товаров в долларах через пробел (целые).\n\n**Формат вывода**\\\nСтрока `Подходит: <число>`. Если подходит хотя бы один товар, на следующей строке их цены в рублях через пробел.',
      tests: [
        {
          input: '90\n5000\n20 75 49 120 55',
          output: 'Подходит: 3\n1800 4410 4950',
          example: true,
        },
        {
          input: '100\n100\n1 2',
          output: 'Подходит: 1\n100',
          example: false,
        },
        {
          input: '80\n1000\n50 60',
          output: 'Подходит: 0',
          example: false,
        },
        {
          input: '1\n10\n10 11 9',
          output: 'Подходит: 2\n10 9',
          example: false,
        },
      ],
    },
  ],
  '7.5': [
    {
      id: '7.5-1',
      kind: 'single',
      prompt: 'Что такое лямбда-функции?',
      options: [
        {
          text: 'Функции, которые можно вызвать только один раз за всю программу',
          correct: false,
        },
        {
          text: 'Функции, которые вызывают сами себя',
          correct: false,
        },
        {
          text: 'Встроенные функции Python для фильтрации и сортировки',
          correct: false,
        },
        {
          text: 'Безымянные функции, которые чаще всего используют один раз, прямо на месте',
          correct: true,
        },
      ],
    },
    {
      id: '7.5-2',
      kind: 'single',
      prompt: 'Что пишется после двоеточия в лямбда-функции?',
      options: [
        {
          text: 'Имя, под которым функцию можно вызвать',
          correct: false,
        },
        {
          text: 'Условие, при котором функция будет вызвана',
          correct: false,
        },
        {
          text: 'Возвращаемое значение, без слова `return`',
          correct: true,
        },
        {
          text: 'Тело функции из нескольких строк, последняя с `return`',
          correct: false,
        },
      ],
    },
    {
      id: '7.5-3',
      kind: 'single',
      prompt: 'Что такое именованный аргумент `key` у `sorted()`?',
      options: [
        {
          text: 'Функция, которая изменяет элементы перед сортировкой, и в результат попадают изменённые значения',
          correct: false,
        },
        {
          text: 'Функция, которая вычисляет ключ для сравнения элементов; сами элементы в результате не меняются',
          correct: true,
        },
        {
          text: 'Номер элемента, с которого начинается сортировка',
          correct: false,
        },
        {
          text: 'Логическое значение: при `True` сортировка идёт по убыванию',
          correct: false,
        },
      ],
    },
    {
      id: '7.5-4',
      kind: 'single',
      prompt: 'Зачем в ключе `(-len(line), line)` стоит минус перед `len`?',
      options: [
        {
          text: 'Чтобы весь результат шёл в обратном порядке: и по длине, и по алфавиту',
          correct: false,
        },
        {
          text: 'Чтобы длинные строки шли первыми, а при равной длине порядок оставался алфавитным',
          correct: true,
        },
        {
          text: 'Чтобы не учитывать пустые строки при сортировке',
          correct: false,
        },
        {
          text: 'Чтобы короткие строки шли первыми, а при равной длине по алфавиту в обратном порядке',
          correct: false,
        },
      ],
    },
    {
      id: '7.5-5',
      kind: 'single',
      prompt: 'Что верно про тело лямбда-функции?',
      options: [
        {
          text: 'В нём можно написать несколько строк, если последняя начинается с `return`',
          correct: false,
        },
        {
          text: 'В нём одно выражение, и его значение функция возвращает',
          correct: true,
        },
        {
          text: 'В нём можно написать цикл `for`, если он помещается в одну строку',
          correct: false,
        },
        {
          text: 'Оно обязательно должно возвращать `True` или `False`',
          correct: false,
        },
      ],
    },
    {
      id: '7.5-6',
      kind: 'single',
      prompt:
        'Какое выражение даёт тот же список, что `list(map(lambda x: x * 2, filter(lambda x: x > 0, data)))`?',
      options: [
        {
          text: '`[x * 2 > 0 for x in data]`',
          correct: false,
        },
        {
          text: '`[x > 0 for x in data if x * 2]`',
          correct: false,
        },
        {
          text: '`[x * 2 for x in data if x > 0]`',
          correct: true,
        },
        {
          text: '`[x for x in data if x * 2 > 0]`',
          correct: false,
        },
      ],
    },
    {
      id: '7.5-7',
      kind: 'multi',
      prompt:
        'Какие из этих функций принимают именованный аргумент `key`? Выберите все верные ответы.',
      options: [
        {
          text: '`min()`',
          correct: true,
        },
        {
          text: '`sort()`',
          correct: true,
        },
        {
          text: '`map()`',
          correct: false,
        },
        {
          text: '`sorted()`',
          correct: true,
        },
        {
          text: '`max()`',
          correct: true,
        },
        {
          text: '`filter()`',
          correct: false,
        },
      ],
    },
    {
      id: '7.5-8',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nlines = ["ba", "abc", "ab", "b"]\nprint(sorted(lines, key=lambda line: (len(line), line)))\n```',
      options: [
        {
          text: "`['b', 'ba', 'ab', 'abc']`",
          correct: false,
        },
        {
          text: "`['b', 'ab', 'ba', 'abc']`",
          correct: true,
        },
        {
          text: "`['ab', 'abc', 'b', 'ba']`",
          correct: false,
        },
        {
          text: "`['abc', 'ab', 'ba', 'b']`",
          correct: false,
        },
      ],
    },
    {
      id: '7.5-9',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nnums = ["10", "9", "100"]\nprint(sorted(nums, key=lambda s: int(s)))\n```',
      options: [
        {
          text: "`['9', '10', '100']`",
          correct: true,
        },
        {
          text: '`[9, 10, 100]`',
          correct: false,
        },
        {
          text: "`['100', '10', '9']`",
          correct: false,
        },
        {
          text: "`['10', '100', '9']`",
          correct: false,
        },
      ],
    },
    {
      id: '7.5-10',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\nprint(list(map(lambda x: x > 2, [1, 2, 3, 4])))\n```',
      answer: '[False, False, True, True]',
    },
    {
      id: '7.5-11',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\nresult = filter(lambda x: x < 0, [3, -1, 0, -5])\nprint(list(result))\n```',
      answer: '[-1, -5]',
    },
    {
      id: '7.5-12',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\nwords = ["cat", "ox", "frog", "bird"]\nprint(max(words, key=lambda w: (len(w), w)))\n```',
      answer: 'frog',
    },
    {
      id: '7.5-13',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\ncalc = lambda a, b: a * b + 1\nprint(calc(2, 3))\n```',
      answer: '7',
    },
    {
      id: '7.5-14',
      kind: 'multi',
      prompt: 'Какие записи лямбда-функций правильные? Выберите все верные ответы.',
      options: [
        {
          text: '`lambda x: x * 2`',
          correct: true,
        },
        {
          text: '`lambda a, b: a + b`',
          correct: true,
        },
        {
          text: '`lambda x: return x * 2`',
          correct: false,
        },
        {
          text: '`lambda x:`',
          correct: false,
        },
        {
          text: '`lambda word: len(word) > 3`',
          correct: true,
        },
      ],
    },
    {
      id: '7.5-15',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\nnums = [3, -7, 5, -1]\nprint(max(nums, key=lambda x: x * x))\n```',
      answer: '-7',
    },
    {
      id: '7.5-16',
      kind: 'code',
      prompt:
        '**Сортировка товаров по цене**\\\nНа сайте магазина кнопка «Сначала дешёвые» сортирует товары по цене, а товары с одинаковой ценой по названию в алфавитном порядке.\n\n**Дополнительная информация**\\\nРеализуйте функцию `sort_goods(goods)`, которая принимает список кортежей `(название, цена)` и возвращает новый отсортированный список.\\\nДля решения следует использовать функцию `sorted()` с аргументом `key` и лямбда-функцию.\n\n**Формат ввода**\\\nВ первой строке число товаров `n`, затем `n` строк: название и цена (целая) через пробел. Названия товаров записаны строчными русскими буквами без `ё`, одним словом.\n\n**Формат вывода**\\\nТовары в отсортированном порядке, по одному в строке: название и цена через пробел.',
      tests: [
        {
          input: '4\nчайник 2500\nкружка 300\nложка 300\nтарелка 450',
          output: 'кружка 300\nложка 300\nтарелка 450\nчайник 2500',
          example: true,
        },
        {
          input: '1\nстол 9000',
          output: 'стол 9000',
          example: false,
        },
        {
          input: '3\nв 1\nб 1\nа 1',
          output: 'а 1\nб 1\nв 1',
          example: false,
        },
        {
          input: '3\nдиван 30000\nкресло 15000\nпуф 3000',
          output: 'пуф 3000\nкресло 15000\nдиван 30000',
          example: false,
        },
      ],
    },
    {
      id: '7.5-17',
      kind: 'code',
      prompt:
        '**Рейтинг олимпиады**\\\nПосле школьной олимпиады нужно опубликовать рейтинг: участники идут по убыванию баллов, а при равных баллах по фамилии в алфавитном порядке.\n\n**Дополнительная информация**\\\nРеализуйте функцию `rating(results)`, которая принимает список кортежей `(фамилия, баллы)` и возвращает отсортированный список.\\\nДля решения следует использовать функцию `sorted()` с аргументом `key`, лямбда-функцию и кортеж в роли ключа.\n\n**Формат ввода**\\\nВ первой строке число участников `n`, затем `n` строк: фамилия и баллы (целые) через пробел. Фамилии записаны латиницей, с заглавной буквы.\n\n**Формат вывода**\\\nСтроки вида `<место>. <фамилия> <баллы>`, места нумеруются с 1.',
      tests: [
        {
          input: '5\nIvanov 87\nKim 95\nOrlova 87\nAbramov 60\nZuev 95',
          output: '1. Kim 95\n2. Zuev 95\n3. Ivanov 87\n4. Orlova 87\n5. Abramov 60',
          example: true,
        },
        {
          input: '1\nLee 100',
          output: '1. Lee 100',
          example: false,
        },
        {
          input: '3\nBob 10\nAmy 10\nCat 10',
          output: '1. Amy 10\n2. Bob 10\n3. Cat 10',
          example: false,
        },
      ],
    },
    {
      id: '7.5-18',
      kind: 'code',
      prompt:
        '**Самое длинное слово для кроссворда**\\\nСоставитель кроссворда ищет в тексте самое длинное слово. Если таких слов несколько, он берёт первое по алфавиту. Регистр не важен: все слова приводятся к нижнему регистру.\n\n**Дополнительная информация**\\\nРеализуйте функцию `longest_word(text)`, которая возвращает это слово в нижнем регистре.\\\nДля решения следует использовать функцию `min()` с аргументом `key`, лямбда-функцию и метод `lower()`.\n\n**Формат ввода**\\\nОдна строка текста. В тексте только латинские буквы и пробелы.\n\n**Формат вывода**\\\nОдно слово в нижнем регистре.',
      tests: [
        {
          input: 'The quick brown fox jumps over the lazy dog',
          output: 'brown',
          example: true,
        },
        {
          input: 'Python',
          output: 'python',
          example: false,
        },
        {
          input: 'cat Dog ant',
          output: 'ant',
          example: false,
        },
        {
          input: 'hello WORLD Ocean',
          output: 'hello',
          example: false,
        },
      ],
    },
    {
      id: '7.5-19',
      kind: 'code',
      prompt:
        '**Фотографии в папке**\\\nПрограмма для печати фотографий получает список файлов из папки и должна показать пользователю только изображения форматов `.jpg` и `.png` (расширение может быть написано в любом регистре: `.JPG`, `.Png`), причём без расширения.\n\n**Дополнительная информация**\\\nРеализуйте функцию `photos(files)`, которая отбирает изображения, отрезает у них расширение (последние 4 символа) и возвращает список имён.\\\nДля решения следует использовать функции `filter()` и `map()`, лямбда-функции, срезы, метод `lower()` и оператор `in`.\n\n**Формат ввода**\\\nОдна строка: имена файлов через пробел.\n\n**Формат вывода**\\\nИмена фотографий без расширения через запятую и пробел или `Фотографий нет`, если их нет.',
      tests: [
        {
          input: 'IMG_001.jpg notes.txt beach.PNG video.mp4 cat.Jpg',
          output: 'IMG_001, beach, cat',
          example: true,
        },
        {
          input: 'a.txt b.doc',
          output: 'Фотографий нет',
          example: false,
        },
        {
          input: 'x.png',
          output: 'x',
          example: false,
        },
        {
          input: 'photo.jpeg pic.jpg',
          output: 'pic',
          example: false,
        },
      ],
    },
  ],
  '7.6': [
    {
      id: '7.6-1',
      kind: 'single',
      prompt: 'Какие два шага нужны, чтобы правильно составить рекурсивную функцию?',
      options: [
        {
          text: 'Задать базовый случай и лямбда-функцию для следующего шага',
          correct: false,
        },
        {
          text: 'Задать рекурсивное правило и глобальный счётчик вызовов',
          correct: false,
        },
        {
          text: 'Задать базовый случай и рекурсивное правило',
          correct: true,
        },
        {
          text: 'Задать начальное значение и цикл, который его изменяет',
          correct: false,
        },
      ],
    },
    {
      id: '7.6-2',
      kind: 'single',
      prompt: 'Что задаёт рекурсивное правило?',
      options: [
        {
          text: 'Сколько раз функция должна вызвать саму себя',
          correct: false,
        },
        {
          text: 'Что вернуть при простейшем значении аргумента',
          correct: false,
        },
        {
          text: 'Как вычислить результат на основе значения функции от более простого параметра',
          correct: true,
        },
        {
          text: 'Как вычислить результат для всех значений сразу, без вызовов функции',
          correct: false,
        },
      ],
    },
    {
      id: '7.6-3',
      kind: 'single',
      prompt:
        'Почему рекурсивная функция `fib(n)`, которая возвращает `fib(n - 1) + fib(n - 2)`, работает медленно уже при `n` около 35?',
      options: [
        {
          text: 'Python выполняет рекурсивные вызовы медленнее, чем любой другой код',
          correct: false,
        },
        {
          text: 'Она много раз заново вычисляет одни и те же значения, и число вызовов растёт очень быстро',
          correct: true,
        },
        {
          text: 'Каждый вызов ждёт, пока пользователь введёт следующее число',
          correct: false,
        },
        {
          text: 'У неё нет базового случая, поэтому она работает бесконечно',
          correct: false,
        },
      ],
    },
    {
      id: '7.6-4',
      kind: 'single',
      prompt: 'Какое утверждение о двух версиях факториала из параграфа верно?',
      options: [
        {
          text: 'Версия с циклом императивная: в ней расписано, как получить результат; рекурсивная декларативная: она повторяет правило n! = (n − 1)! × n',
          correct: true,
        },
        {
          text: 'Обе версии декларативные, потому что обе возвращают результат через `return`',
          correct: false,
        },
        {
          text: 'Версия с циклом декларативная: в ней описано, что нужно получить; рекурсивная императивная: в ней по шагам расписан процесс',
          correct: false,
        },
        {
          text: 'Рекурсивная версия императивная, потому что функция много раз вызывает сама себя',
          correct: false,
        },
      ],
    },
    {
      id: '7.6-5',
      kind: 'multi',
      prompt: 'Какие утверждения верны по параграфу о рекурсии? Выберите все верные ответы.',
      options: [
        {
          text: 'Рекурсивная версия факториала ближе к декларативному стилю',
          correct: true,
        },
        {
          text: 'Рекурсивная функция в процессе работы вызывает саму себя',
          correct: true,
        },
        {
          text: 'Рекурсивное правило задаёт, сколько раз функция вызовет саму себя',
          correct: false,
        },
        {
          text: 'Рекурсивная версия всегда работает быстрее версии с циклом',
          correct: false,
        },
        {
          text: 'Базовый случай задаёт результат для простейшего значения аргумента',
          correct: true,
        },
        {
          text: 'Императивный стиль описывает, что нужно получить, а не как',
          correct: false,
        },
      ],
    },
    {
      id: '7.6-6',
      kind: 'input',
      prompt:
        'Случай, в котором рекурсивная функция сразу возвращает результат, не вызывая саму себя, называется ... случаем. Впишите пропущенное слово.',
      answer: 'базовым',
    },
    {
      id: '7.6-7',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ndef f(n):\n    if n == 0:\n        return 0\n    print(n)\n    return f(n - 1)\n\nf(3)\n```',
      options: [
        {
          text: 'Вариант А\n\n```pyout\n3\n2\n1\n```',
          correct: true,
        },
        {
          text: 'Вариант Б\n\n```pyout\n3\n2\n1\n0\n```',
          correct: false,
        },
        {
          text: '`3`',
          correct: false,
        },
        {
          text: 'Вариант Г\n\n```pyout\n1\n2\n3\n```',
          correct: false,
        },
      ],
    },
    {
      id: '7.6-8',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ndef f(n):\n    if n == 0:\n        return\n    f(n - 1)\n    print(n)\n\nf(3)\n```',
      options: [
        {
          text: '`3`',
          correct: false,
        },
        {
          text: 'Вариант Б\n\n```pyout\n3\n2\n1\n```',
          correct: false,
        },
        {
          text: 'Вариант В\n\n```pyout\n0\n1\n2\n3\n```',
          correct: false,
        },
        {
          text: 'Вариант Г\n\n```pyout\n1\n2\n3\n```',
          correct: true,
        },
      ],
    },
    {
      id: '7.6-9',
      kind: 'multi',
      prompt: 'Какие из программ выведут `6`? Выберите все верные ответы.',
      options: [
        {
          text: 'Вариант А\n\n```python\ndef f(n):\n    r = 1\n    for i in range(1, n):\n        r *= i\n    return r\n\nprint(f(3))\n```',
          correct: false,
        },
        {
          text: 'Вариант Б\n\n```python\ndef f(n):\n    if n == 1:\n        return 1\n    return f(n - 1) * n\n\nprint(f(3))\n```',
          correct: true,
        },
        {
          text: 'Вариант В\n\n```python\ndef f(n):\n    if n == 0:\n        return 0\n    return f(n - 1) + n\n\nprint(f(3))\n```',
          correct: true,
        },
        {
          text: 'Вариант Г\n\n```python\ndef f(n):\n    if n == 0:\n        return 0\n    return f(n - 1) * n\n\nprint(f(3))\n```',
          correct: false,
        },
        {
          text: 'Вариант Д\n\n```python\ndef f(n):\n    if n == 0:\n        return 1\n    return f(n - 1) * (n - 1)\n\nprint(f(3))\n```',
          correct: false,
        },
        {
          text: 'Вариант Е\n\n```python\ndef f(n):\n    if n == 0:\n        return 1\n    return f(n - 1) * n\n\nprint(f(3))\n```',
          correct: true,
        },
      ],
    },
    {
      id: '7.6-10',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef f(n):\n    if n == 0:\n        return 0\n    return f(n - 1) + n\n\nprint(f(4))\n```',
      answer: '10',
    },
    {
      id: '7.6-11',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef s(n):\n    if n < 10:\n        return n\n    return s(n // 10) + n % 10\n\nprint(s(1234))\n```',
      answer: '10',
    },
    {
      id: '7.6-12',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\n```python\ndef rev(s):\n    if s == "":\n        return ""\n    return rev(s[1:]) + s[0]\n\nprint(rev("abc"))\n```',
      answer: 'cba',
    },
    {
      id: '7.6-13',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\ndef countdown(n):\n    print(n)\n    countdown(n - 1)\n\ncountdown(3)\n```',
      options: [
        {
          text: '`3`, `2`, `1` на отдельных строках',
          correct: false,
        },
        {
          text: '`3`, `2`, `1`, `0` на отдельных строках',
          correct: false,
        },
        {
          text: 'числа `3`, `2`, `1`, `0`, `-1`, … и затем ошибку `RecursionError`',
          correct: true,
        },
        {
          text: 'ошибку `NameError`: функция вызывает саму себя до того, как объявлена',
          correct: false,
        },
      ],
    },
    {
      id: '7.6-14',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\n```python\ndef F(n):\n    if n <= 1:\n        return 1\n    return F(n - 1) + 2 * F(n - 2)\n\nprint(F(5))\n```',
      answer: '21',
    },
    {
      id: '7.6-15',
      kind: 'multi',
      prompt: 'Какие утверждения об ограничениях рекурсии верны? Выберите все верные ответы.',
      options: [
        {
          text: 'Без базового случая функция вызывает себя, пока Python не прервёт её ошибкой `RecursionError`',
          correct: true,
        },
        {
          text: 'Даже с правильным базовым случаем слишком глубокая рекурсия вызывает `RecursionError`',
          correct: true,
        },
        {
          text: 'Ошибку `RecursionError` можно получить, только если забыть базовый случай',
          correct: false,
        },
        {
          text: 'Пока самый глубокий вызов не вернул результат, внешние вызовы не закончены и хранятся в памяти',
          correct: true,
        },
        {
          text: 'Python ограничивает только число вызовов функции за программу, а не их вложенность',
          correct: false,
        },
      ],
    },
    {
      id: '7.6-16',
      kind: 'code',
      prompt:
        '**Факториал**\\\nФакториал числа `n` это произведение всех натуральных чисел от 1 до `n`: `n! = 1 × 2 × … × n`. По определению `0! = 1`.\\\nНапишите программу, которая читает `n` и выводит `n!`.\n\n**Дополнительная информация**\\\nРеализуйте **рекурсивную** функцию `fact(n)`, которая возвращает факториал числа `n`.\\\nДля решения следует использовать рекурсию с базовым случаем.\n\n**Формат ввода**\\\nОдна строка: целое число `n` от 0 до 20.\n\n**Формат вывода**\\\nОдно целое число: `n!`.',
      tests: [
        {
          input: '5',
          output: '120',
          example: true,
        },
        {
          input: '0',
          output: '1',
          example: false,
        },
        {
          input: '1',
          output: '1',
          example: false,
        },
        {
          input: '10',
          output: '3628800',
          example: false,
        },
      ],
    },
    {
      id: '7.6-17',
      kind: 'code',
      prompt:
        '**Сумма от 1 до n**\\\nНужно найти сумму всех натуральных чисел от 1 до `n`: `1 + 2 + … + n`.\\\nНапишите программу, которая читает `n` и выводит эту сумму.\n\n**Дополнительная информация**\\\nРеализуйте **рекурсивную** функцию `total(n)`, которая возвращает сумму чисел от 1 до `n`.\\\nДля решения следует использовать рекурсию с базовым случаем.\n\n**Формат ввода**\\\nОдна строка: целое число `n` от 1 до 500.\n\n**Формат вывода**\\\nОдно целое число: сумма.',
      tests: [
        {
          input: '4',
          output: '10',
          example: true,
        },
        {
          input: '1',
          output: '1',
          example: false,
        },
        {
          input: '10',
          output: '55',
          example: false,
        },
        {
          input: '100',
          output: '5050',
          example: false,
        },
      ],
    },
    {
      id: '7.6-18',
      kind: 'code',
      prompt:
        '**Степень числа**\\\nСтепень `a` в степени `n` это произведение `n` одинаковых множителей `a`: `a ** n = a × a × … × a`. По определению любое число в степени 0 равно 1.\\\nНапишите программу, которая читает `a` и `n` и выводит `a` в степени `n`, не используя оператор `**`.\n\n**Дополнительная информация**\\\nРеализуйте **рекурсивную** функцию `power(a, n)`, которая возвращает `a` в степени `n`.\\\nДля решения следует использовать рекурсию с базовым случаем.\n\n**Формат ввода**\\\nДве строки: целое число `a` и целое число `n` от 0 до 30.\n\n**Формат вывода**\\\nОдно целое число: `a` в степени `n`.',
      tests: [
        {
          input: '2\n10',
          output: '1024',
          example: true,
        },
        {
          input: '7\n0',
          output: '1',
          example: false,
        },
        {
          input: '5\n1',
          output: '5',
          example: false,
        },
        {
          input: '-3\n3',
          output: '-27',
          example: false,
        },
        {
          input: '10\n6',
          output: '1000000',
          example: false,
        },
      ],
    },
  ],
  '8.1': [
    {
      id: '8.1-1',
      kind: 'single',
      prompt: 'Что возвращает метод `read()`?',
      options: [
        {
          text: 'Только первую строку файла вместе с переносом `\\n`',
          correct: false,
        },
        {
          text: 'Одну строку со всем содержимым файла, переносы `\\n` остаются внутри неё',
          correct: true,
        },
        {
          text: 'Список строк файла, каждая строка отдельным элементом',
          correct: false,
        },
        {
          text: 'Одну строку со всем содержимым файла, переносы `\\n` из неё удалены',
          correct: false,
        },
      ],
    },
    {
      id: '8.1-2',
      kind: 'single',
      prompt: 'Файл открыт, и `read()` уже вызван один раз. Что вернёт второй вызов `read()`?',
      options: [
        {
          text: 'Пустую строку `""`: указатель уже в конце файла',
          correct: true,
        },
        {
          text: 'Снова всё содержимое файла: `read()` каждый раз читает с начала',
          correct: false,
        },
        {
          text: 'Ошибку: файл можно прочитать только один раз',
          correct: false,
        },
        {
          text: 'Последнюю строку файла',
          correct: false,
        },
      ],
    },
    {
      id: '8.1-3',
      kind: 'multi',
      prompt: 'Какие утверждения о методе `readline()` верны? Выберите все верные ответы.',
      options: [
        {
          text: 'Каждый следующий вызов считывает следующую непрочитанную строку',
          correct: true,
        },
        {
          text: 'Он убирает символ `\\n` в конце строки',
          correct: false,
        },
        {
          text: 'Он возвращает список из одной строки',
          correct: false,
        },
        {
          text: 'Он считывает одну строку файла вместе с символом `\\n` в конце',
          correct: true,
        },
        {
          text: 'Дойдя до конца файла, он снова начинает читать с первой строки',
          correct: false,
        },
      ],
    },
    {
      id: '8.1-4',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\nФайл `names.txt` (после последней строки переноса нет):\n\n```pyplain\nАнна\nБорис\nВиктор\nГалина\nДенис\n```\n\n```python\ncount = 0\nfor line in open("names.txt"):\n    if "а" in line:\n        count = count + 1\nprint(count)\n```',
      answer: '2',
    },
    {
      id: '8.1-5',
      kind: 'multi',
      prompt: 'Какие утверждения о методе `readlines()` верны? Выберите все верные ответы.',
      options: [
        {
          text: 'Он возвращает список, в котором каждая строка файла отдельный элемент',
          correct: true,
        },
        {
          text: 'Он удаляет символы `\\n` из строк',
          correct: false,
        },
        {
          text: 'Он возвращает итератор, который нужно обернуть в `list()`',
          correct: false,
        },
        {
          text: 'Он читает только первую строку файла',
          correct: false,
        },
        {
          text: 'Он даёт тот же список, что и цикл `for line in file` с `append(line)`',
          correct: true,
        },
      ],
    },
    {
      id: '8.1-6',
      kind: 'single',
      prompt:
        'В каком случае в `open()` достаточно указать только имя файла, например `open("names.txt")`?',
      options: [
        {
          text: 'Когда в имени файла нет русских букв',
          correct: false,
        },
        {
          text: 'Всегда: Python сам найдёт файл на диске по имени',
          correct: false,
        },
        {
          text: 'Когда у файла расширение `.txt`',
          correct: false,
        },
        {
          text: 'Когда файл лежит в той же папке, что и программа `.py`',
          correct: true,
        },
      ],
    },
    {
      id: '8.1-7',
      kind: 'single',
      prompt: 'Почему в пути к файлу вместо обратного слэша `\\` советуют писать обычный `/`?',
      options: [
        {
          text: 'Обратный слэш работает только на macOS',
          correct: false,
        },
        {
          text: 'С `/` файл открывается быстрее',
          correct: false,
        },
        {
          text: '`\\` вместе со следующим символом может прочитаться как особый символ, например `\\n` в `C:\\Users\\new_folder`',
          correct: true,
        },
        {
          text: 'С `\\` Python ищет файл только в папке с программой',
          correct: false,
        },
      ],
    },
    {
      id: '8.1-8',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\nФайл `names.txt` (после последней строки переноса нет):\n\n```pyplain\nАнна\nБорис\nВиктор\nГалина\nДенис\n```\n\n```python\nlines = open("names.txt").readlines()\nprint(lines[-1], len(lines[0]))\n```',
      options: [
        {
          text: '`Денис 4`',
          correct: false,
        },
        {
          text: '`Денис 5`',
          correct: true,
        },
        {
          text: '`Анна 5`',
          correct: false,
        },
        {
          text: '`Денис\\n 5`',
          correct: false,
        },
      ],
    },
    {
      id: '8.1-9',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\nФайл `numbers.txt`:\n\n```pyplain\n3\n8\n5\n10\n```\n\n```python\ndata = open("numbers.txt").readlines()\nprint(data[0] + data[1])\n```',
      options: [
        {
          text: '`11`',
          correct: false,
        },
        {
          text: 'Ошибка `TypeError`',
          correct: false,
        },
        {
          text: 'Вариант В\n\n```pyout\n3\n8\n```',
          correct: true,
        },
        {
          text: '`38`',
          correct: false,
        },
      ],
    },
    {
      id: '8.1-10',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\nФайл `names.txt` (после последней строки переноса нет):\n\n```pyplain\nАнна\nБорис\nВиктор\nГалина\nДенис\n```\n\n```python\nf = open("names.txt")\nf.readline()\ns = f.readline()\nprint(len(s))\n```',
      answer: '6',
    },
    {
      id: '8.1-11',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\nФайл `names.txt` (после последней строки переноса нет):\n\n```pyplain\nАнна\nБорис\nВиктор\nГалина\nДенис\n```\n\n```python\nn = 0\nfor line in open("names.txt"):\n    n += 1\nprint(n, line)\n```',
      answer: '5 Денис',
    },
    {
      id: '8.1-12',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите ответ.\n\nФайл `numbers.txt`:\n\n```pyplain\n3\n8\n5\n10\n```\n\n```python\nnums = [int(i) for i in open("numbers.txt")]\nprint(max(nums) - min(nums))\n```',
      answer: '7',
    },
    {
      id: '8.1-13',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\nФайл `names.txt` (после последней строки переноса нет):\n\n```pyplain\nАнна\nБорис\nВиктор\nГалина\nДенис\n```\n\n```python\nfile = open("names.txt")\nfirst = file.readline()\nprint(first + "!")\n```',
      options: [
        {
          text: '`Анна!`',
          correct: false,
        },
        {
          text: 'Вариант Б\n\n```pyout\nАнна\n!\n```',
          correct: true,
        },
        {
          text: '`Анна\\n!`',
          correct: false,
        },
        {
          text: '`!`',
          correct: false,
        },
      ],
    },
    {
      id: '8.1-14',
      kind: 'multi',
      prompt: 'Какие утверждения верны? Выберите все верные ответы.',
      options: [
        {
          text: 'Метод `strip()` убирает символ `\\n` в конце строки, прочитанной из файла',
          correct: true,
        },
        {
          text: 'Файл, открытый в блоке `with open(...) as file:`, закрывается сам, когда блок заканчивается',
          correct: true,
        },
        {
          text: 'После `file.close()` читать из файла нельзя',
          correct: true,
        },
        {
          text: '`int("5\\n")` вызывает ошибку из-за символа переноса',
          correct: false,
        },
        {
          text: "`\"10 15\\n\".split()` даёт `['10', '15\\n']`",
          correct: false,
        },
      ],
    },
    {
      id: '8.1-15',
      kind: 'input',
      prompt:
        'Что выведет программа? Впишите вывод.\n\nФайл `names.txt` (после последней строки переноса нет):\n\n```pyplain\nАнна\nБорис\nВиктор\nГалина\nДенис\n```\n\n```python\nfile = open("names.txt")\nlines = file.readlines()\nprint(len(lines), len(file.readline()))\n```',
      answer: '5 0',
    },
    {
      id: '8.1-16',
      kind: 'code',
      inputFile: 'input.txt',
      prompt:
        '**Продажи за месяц**\\\nКассовый аппарат кофейни сохраняет в файл `input.txt` выручку за каждый день месяца, по одному числу в строке. Владелец хочет знать число рабочих дней в файле, общую выручку и лучшую дневную выручку.\\\nНапишите программу, которая читает файл и выводит итог.\n\n**Дополнительная информация**\\\nДля решения следует использовать списочное выражение по строкам файла и функции `len()` и `max()`.\n\n**Формат файла**\\\nКаждая строка: целое неотрицательное число. Строк хотя бы одна.\n\n**Формат вывода**\\\nТри строки: `Дней: <число>`, `Выручка: <число>`, `Лучший день: <число>`.',
      tests: [
        {
          input: '12000\n9500\n15300\n8000',
          output: 'Дней: 4\nВыручка: 44800\nЛучший день: 15300',
          example: true,
        },
        {
          input: '500',
          output: 'Дней: 1\nВыручка: 500\nЛучший день: 500',
          example: false,
        },
        {
          input: '0\n0\n7',
          output: 'Дней: 3\nВыручка: 7\nЛучший день: 7',
          example: false,
        },
        {
          input: '100\n200\n300\n200\n100',
          output: 'Дней: 5\nВыручка: 900\nЛучший день: 300',
          example: false,
        },
      ],
    },
    {
      id: '8.1-17',
      kind: 'code',
      inputFile: 'input.txt',
      prompt:
        '**Ошибки в журнале сервера**\\\nСервер пишет журнал работы в файл `input.txt`: каждая строка это одно событие. Строки с ошибками содержат слово `ERROR`. Администратор хочет знать, сколько было ошибок, и увидеть текст первой из них вместе с номером строки (строки нумеруются с 1).\n\n**Дополнительная информация**\\\nДля решения следует использовать перебор файла в цикле `for`, оператор `in` и метод `strip()`.\n\n**Формат файла**\\\nНесколько строк произвольного текста.\n\n**Формат вывода**\\\nЕсли ошибок нет, строка `Ошибок нет`. Иначе две строки: `Ошибок: <число>` и `Первая: строка <номер>: <текст строки без переноса>`.',
      tests: [
        {
          input: '09:00 INFO start\n09:05 ERROR disk full\n09:06 INFO retry\n09:07 ERROR disk full',
          output: 'Ошибок: 2\nПервая: строка 2: 09:05 ERROR disk full',
          example: true,
        },
        {
          input: '10:00 INFO ok\n10:01 INFO ok',
          output: 'Ошибок нет',
          example: false,
        },
        {
          input: 'ERROR at boot',
          output: 'Ошибок: 1\nПервая: строка 1: ERROR at boot',
          example: false,
        },
        {
          input: 'a\nb\nc\nd ERROR x',
          output: 'Ошибок: 1\nПервая: строка 4: d ERROR x',
          example: false,
        },
      ],
    },
    {
      id: '8.1-18',
      kind: 'code',
      inputFile: 'input.txt',
      prompt:
        '**Отбор измерений**\\\nДатчик записал измерения в файл `input.txt`. В первой строке два числа: `N`, количество измерений, и `K`. Далее `N` строк, по одному целому числу. Инженера интересуют измерения, кратные `K`: сколько их и какое из них самое большое.\n\n**Дополнительная информация**\\\nДля решения следует использовать методы `readline()`, `split()` и `readlines()`, распаковку и списочное выражение.\n\n**Формат вывода**\\\nЕсли кратных нет, строка `Кратных нет`. Иначе две строки: `Кратных: <число>` и `Максимальное: <число>`.',
      tests: [
        {
          input: '6 3\n12\n7\n30\n5\n9\n11',
          output: 'Кратных: 3\nМаксимальное: 30',
          example: true,
        },
        {
          input: '3 10\n1\n2\n3',
          output: 'Кратных нет',
          example: false,
        },
        {
          input: '1 1\n42',
          output: 'Кратных: 1\nМаксимальное: 42',
          example: false,
        },
        {
          input: '5 7\n70\n14\n700\n8\n0',
          output: 'Кратных: 4\nМаксимальное: 700',
          example: false,
        },
      ],
    },
    {
      id: '8.1-19',
      kind: 'code',
      inputFile: 'input.txt',
      prompt:
        '**Таблица результатов**\\\nСудьи соревнования по гимнастике записали оценки в файл `input.txt`: каждая строка это один спортсмен, в строке через пробел его оценки за несколько упражнений (у всех спортсменов одинаковое число упражнений). Нужно вывести сумму баллов каждого спортсмена и номер победителя (спортсмены нумеруются с 1, при равенстве побеждает меньший номер).\n\n**Дополнительная информация**\\\nДля решения следует использовать вложенное списочное выражение и метод `split()`.\n\n**Формат вывода**\\\nДля каждого спортсмена строка `Спортсмен <номер>: <сумма>`, затем `Победитель: <номер>`.',
      tests: [
        {
          input: '8 9 7\n9 9 6\n7 8 10',
          output: 'Спортсмен 1: 24\nСпортсмен 2: 24\nСпортсмен 3: 25\nПобедитель: 3',
          example: true,
        },
        {
          input: '10 10',
          output: 'Спортсмен 1: 20\nПобедитель: 1',
          example: false,
        },
        {
          input: '5 5\n6 4\n4 6',
          output: 'Спортсмен 1: 10\nСпортсмен 2: 10\nСпортсмен 3: 10\nПобедитель: 1',
          example: false,
        },
        {
          input: '1 2 3 4\n4 3 2 2\n0 0 0 11',
          output: 'Спортсмен 1: 10\nСпортсмен 2: 11\nСпортсмен 3: 11\nПобедитель: 2',
          example: false,
        },
      ],
    },
    {
      id: '8.1-20',
      kind: 'code',
      inputFile: 'input.txt',
      prompt:
        '**Объём сочинения**\\\nУченик сохранил черновик сочинения в файл `input.txt`. Учитель хочет быстро узнать число слов и число предложений. Словом считается любая последовательность символов между пробелами и переносами строк. Предложение заканчивается одним из знаков `.`, `!` или `?` (многоточий и сочетаний вроде `?!` в тексте нет).\n\n**Дополнительная информация**\\\nДля решения следует использовать методы `read()`, `split()` и `count()` и функцию `len()`.\n\n**Формат вывода**\\\nДве строки: `Слов: <число>` и `Предложений: <число>`.',
      tests: [
        {
          input: 'Лето было жарким. Мы ездили на море!\nА вы были на море?',
          output: 'Слов: 12\nПредложений: 3',
          example: true,
        },
        {
          input: 'Одно слово.',
          output: 'Слов: 2\nПредложений: 1',
          example: false,
        },
        {
          input: 'Первая строка без точки\nи вторая тоже',
          output: 'Слов: 7\nПредложений: 0',
          example: false,
        },
        {
          input: 'Да. Нет. Может быть.\nКто знает?',
          output: 'Слов: 6\nПредложений: 4',
          example: false,
        },
      ],
    },
  ],
  '9.1': [
    {
      id: '9.1-1',
      kind: 'single',
      prompt: 'Как в параграфе делятся модули Python?',
      options: [
        {
          text: 'Модули для ЕГЭ, модули для сайтов и модули для игр',
          correct: false,
        },
        {
          text: 'Встроенные функции, методы и пользовательские модули',
          correct: false,
        },
        {
          text: 'Модули стандартной библиотеки, внешние (сторонние) и пользовательские',
          correct: true,
        },
        {
          text: 'Стандартные модули и модули, которые нельзя импортировать',
          correct: false,
        },
      ],
    },
    {
      id: '9.1-2',
      kind: 'multi',
      prompt:
        'Какие из этих модулей относятся к стандартной библиотеке Python? Выберите все верные ответы.',
      options: [
        {
          text: '`random`',
          correct: true,
        },
        {
          text: 'Модуль, который вы сами написали для расчёта объёма банок',
          correct: false,
        },
        {
          text: 'Модуль для работы с нейросетями, скачанный из интернета и установленный',
          correct: false,
        },
        {
          text: '`datetime`',
          correct: true,
        },
        {
          text: '`math`',
          correct: true,
        },
      ],
    },
    {
      id: '9.1-3',
      kind: 'single',
      prompt:
        'Чем различается обращение к функции после `import message` и после `from message import print_message`?',
      options: [
        {
          text: 'Разницы нет: в обоих случаях можно писать и так, и так',
          correct: false,
        },
        {
          text: 'После `import message` пишут `message.print_message()`, после `from ... import` можно `print_message()` напрямую',
          correct: true,
        },
        {
          text: 'После `import message` функцию вызывают напрямую, а после `from ... import` через имя модуля',
          correct: false,
        },
        {
          text: 'После `from ... import` функцию нельзя вызвать, она доступна только для чтения',
          correct: false,
        },
      ],
    },
    {
      id: '9.1-4',
      kind: 'multi',
      prompt:
        'Почему не рекомендуется писать `from some_module import *`? Выберите все верные ответы.',
      options: [
        {
          text: 'Если в программе уже есть объект с таким именем, он будет перезаписан',
          correct: true,
        },
        {
          text: 'Такой импорт затрудняет чтение и отладку кода',
          correct: true,
        },
        {
          text: 'После такого импорта функции модуля вызываются только через имя модуля',
          correct: false,
        },
        {
          text: 'Так можно импортировать только пользовательские модули',
          correct: false,
        },
        {
          text: 'Так импортируется только первая функция модуля',
          correct: false,
        },
      ],
    },
    {
      id: '9.1-5',
      kind: 'input',
      prompt:
        'Рядом с программой лежит модуль `message.py`. Что выведет программа? Впишите вывод.\n\nФайл `message.py`:\n\n```python\nhello = "Hello all"\n\ndef print_message(text):\n    print("Message: " + text)\n```\n\n```python\nimport message as mes\nfrom message import hello as text\n\nprint(text + "!")\n```',
      answer: 'Hello all!',
    },
    {
      id: '9.1-6',
      kind: 'single',
      prompt: 'Какие модули понадобятся на ЕГЭ, судя по параграфу?',
      options: [
        {
          text: 'Свои пользовательские модули, которые нужно написать заранее',
          correct: false,
        },
        {
          text: 'Только сторонние модули, скачанные из интернета',
          correct: false,
        },
        {
          text: 'Встроенные, уже реализованные модули, например `math` и `itertools`; свои создавать не нужно',
          correct: true,
        },
        {
          text: 'Никакие: на ЕГЭ импорт запрещён',
          correct: false,
        },
      ],
    },
    {
      id: '9.1-7',
      kind: 'input',
      prompt:
        'Каким ключевым словом задают псевдоним при импорте, например `import message ... mes`? Впишите слово.',
      answer: 'as',
    },
    {
      id: '9.1-8',
      kind: 'single',
      prompt:
        'Рядом с программой лежит модуль `message.py`. Что выведет программа?\n\nФайл `message.py`:\n\n```python\nhello = "Hello all"\n\ndef print_message(text):\n    print("Message: " + text)\n```\n\n```python\nimport message as mes\nprint(message.hello)\n```',
      options: [
        {
          text: '`mes`',
          correct: false,
        },
        {
          text: 'Ошибка `NameError`',
          correct: true,
        },
        {
          text: '`Hello all`',
          correct: false,
        },
        {
          text: '`Message: Hello all`',
          correct: false,
        },
      ],
    },
    {
      id: '9.1-9',
      kind: 'multi',
      prompt:
        'Рядом с программой лежит модуль `message.py`. Какие из программ выведут `Message: OK`? Выберите все верные ответы.\n\nФайл `message.py`:\n\n```python\nhello = "Hello all"\n\ndef print_message(text):\n    print("Message: " + text)\n```',
      options: [
        {
          text: 'Вариант А\n\n```python\nfrom message import print_message\nprint_message("OK")\n```',
          correct: true,
        },
        {
          text: 'Вариант Б\n\n```python\nfrom message import print_message\nmessage.print_message("OK")\n```',
          correct: false,
        },
        {
          text: 'Вариант В\n\n```python\nfrom message import print_message as show\nprint_message("OK")\n```',
          correct: false,
        },
        {
          text: 'Вариант Г\n\n```python\nimport message\nmessage.print_message("OK")\n```',
          correct: true,
        },
        {
          text: 'Вариант Д\n\n```python\nimport message as m\nm.print_message("OK")\n```',
          correct: true,
        },
        {
          text: 'Вариант Е\n\n```python\nimport message\nprint_message("OK")\n```',
          correct: false,
        },
      ],
    },
    {
      id: '9.1-10',
      kind: 'input',
      prompt:
        'Рядом с программой лежит модуль `message.py`. Что выведет программа? Впишите ответ.\n\nФайл `message.py`:\n\n```python\nhello = "Hello all"\n\ndef print_message(text):\n    print("Message: " + text)\n```\n\n```python\nfrom message import print_message as display\ndisplay("Hi")\n```',
      answer: 'Message: Hi',
    },
    {
      id: '9.1-11',
      kind: 'input',
      prompt:
        'Рядом с программой лежит модуль `message.py`. Что выведет программа? Впишите ответ.\n\nФайл `message.py`:\n\n```python\nhello = "Hello all"\n\ndef print_message(text):\n    print("Message: " + text)\n```\n\n```python\nhello = "Привет"\nfrom message import *\nprint(hello)\n```',
      answer: 'Hello all',
    },
    {
      id: '9.1-12',
      kind: 'input',
      prompt:
        'Рядом с программой лежит модуль `message.py`. Что выведет программа? Впишите ответ.\n\nФайл `message.py`:\n\n```python\nhello = "Hello all"\n\ndef print_message(text):\n    print("Message: " + text)\n```\n\n```python\nfrom message import hello as welcome\nhello = "Bye"\nprint(welcome, hello)\n```',
      answer: 'Hello all Bye',
    },
    {
      id: '9.1-13',
      kind: 'multi',
      prompt: 'Какие строки импорта записаны без ошибки? Выберите все верные ответы.',
      options: [
        {
          text: '`import math`',
          correct: true,
        },
        {
          text: '`from math import sqrt, pi`',
          correct: true,
        },
        {
          text: '`import sqrt from math`',
          correct: false,
        },
        {
          text: '`from math import sqrt as root`',
          correct: true,
        },
        {
          text: '`from math import sqrt as`',
          correct: false,
        },
        {
          text: '`import math as m`',
          correct: true,
        },
      ],
    },
    {
      id: '9.1-14',
      kind: 'single',
      prompt:
        'Что выведет программа?\n\n```python\nfrom math import sqrt\n\nprint(math.sqrt(16))\n```',
      options: [
        {
          text: '`4.0`',
          correct: false,
        },
        {
          text: '`4`',
          correct: false,
        },
        {
          text: 'ошибку `NameError`',
          correct: true,
        },
        {
          text: '`sqrt(16)`',
          correct: false,
        },
      ],
    },
    {
      id: '9.1-15',
      kind: 'input',
      prompt:
        'Рядом с программой лежит модуль `message.py`. Что выведет программа? Впишите вывод.\n\nФайл `message.py`:\n\n```python\nhello = "Hello all"\n\ndef print_message(text):\n    print("Message: " + text)\n```\n\n```python\nimport message\nfrom message import print_message as show\n\nshow(message.hello)\n```',
      answer: 'Message: Hello all',
    },
    {
      id: '9.1-16',
      kind: 'code',
      prompt:
        '**Диагональ телевизора**\\\nРазмер телевизора указывают по диагонали экрана. Магазин знает ширину и высоту экрана в сантиметрах и хочет посчитать диагональ по теореме Пифагора: `√(ширина² + высота²)`.\\\nНапишите программу, которая читает ширину и высоту и выводит диагональ.\n\n**Дополнительная информация**\\\nДля решения следует использовать импорт модуля `math` целиком и функцию `math.sqrt()`.\n\n**Формат ввода**\\\nДве строки: ширина и высота (целые положительные).\n\n**Формат вывода**\\\nОдно дробное число: диагональ.',
      tests: [
        {
          input: '80\n60',
          output: '100.0',
          example: true,
        },
        {
          input: '3\n4',
          output: '5.0',
          example: false,
        },
        {
          input: '120\n50',
          output: '130.0',
          example: false,
        },
        {
          input: '160\n90',
          output: '183.5755975068582',
          example: false,
        },
      ],
    },
    {
      id: '9.1-17',
      kind: 'code',
      prompt:
        '**Формула Герона**\\\nЗемлемер измерил три стороны треугольного участка и хочет узнать его площадь. По формуле Герона площадь равна `√(p(p − a)(p − b)(p − c))`, где `p = (a + b + c) / 2` это полупериметр.\\\nНапишите программу, которая читает три стороны и выводит площадь.\n\n**Дополнительная информация**\\\nСчитайте строго в таком порядке: `p = (a + b + c) / 2`, затем `sqrt(p * (p - a) * (p - b) * (p - c))`.\\\nДля решения следует использовать импорт отдельного объекта: функции `sqrt` из модуля `math`.\n\n**Формат ввода**\\\nТри строки: стороны треугольника (целые, треугольник существует).\n\n**Формат вывода**\\\nОдно дробное число: площадь.',
      tests: [
        {
          input: '3\n4\n5',
          output: '6.0',
          example: true,
        },
        {
          input: '5\n5\n6',
          output: '12.0',
          example: false,
        },
        {
          input: '13\n14\n15',
          output: '84.0',
          example: false,
        },
        {
          input: '10\n10\n12',
          output: '48.0',
          example: false,
        },
      ],
    },
    {
      id: '9.1-18',
      kind: 'code',
      prompt:
        '**Автобусы для экскурсии**\\\nШкола везёт учеников на экскурсию. В автобусе `seats` мест, едет `pupils` учеников. Нужно заказать столько автобусов, чтобы всем хватило мест: число `pupils / seats` округляется вверх.\\\nНапишите программу, которая читает число учеников и мест в автобусе и выводит, сколько автобусов заказать.\n\n**Дополнительная информация**\\\nДля решения следует использовать функцию `ceil` из модуля `math`, импортированную под псевдонимом `round_up`.\n\n**Формат ввода**\\\nДве строки: число учеников и мест в автобусе (целые положительные).\n\n**Формат вывода**\\\nОдно целое число.',
      tests: [
        {
          input: '100\n45',
          output: '3',
          example: true,
        },
        {
          input: '90\n45',
          output: '2',
          example: false,
        },
        {
          input: '1\n50',
          output: '1',
          example: false,
        },
        {
          input: '46\n45',
          output: '2',
          example: false,
        },
      ],
    },
    {
      id: '9.1-19',
      kind: 'code',
      prompt:
        '**Рассадка гостей**\\\nОрганизатор свадьбы хочет знать, сколькими способами можно рассадить `n` гостей на `n` стульев в ряд. Это число равно факториалу: `n! = 1 × 2 × ... × n` (и `0! = 1`).\\\nНапишите программу, которая читает `n` и выводит число способов.\n\n**Дополнительная информация**\\\nФункция `factorial` из модуля `math` принимает целое неотрицательное число и возвращает его факториал.\\\nДля решения следует использовать импорт модуля `math` под псевдонимом `m` и функцию `m.factorial()`.\n\n**Формат ввода**\\\nОдна строка: `n` (целое, от 0 до 30).\n\n**Формат вывода**\\\nОдно целое число.',
      tests: [
        {
          input: '5',
          output: '120',
          example: true,
        },
        {
          input: '0',
          output: '1',
          example: false,
        },
        {
          input: '1',
          output: '1',
          example: false,
        },
        {
          input: '10',
          output: '3628800',
          example: false,
        },
        {
          input: '30',
          output: '265252859812191058636308480000000',
          example: false,
        },
      ],
    },
    {
      id: '9.1-20',
      kind: 'code',
      prompt:
        '**Одинаковые подарочные наборы**\\\nУ кондитера `a` шоколадок и `b` мармеладок. Он хочет разложить всё в одинаковые подарочные наборы без остатка, и наборов должно быть как можно больше. Количество наборов равно наибольшему общему делителю (НОД) чисел `a` и `b`.\\\nНапишите программу, которая выводит число наборов и состав одного набора.\n\n**Дополнительная информация**\\\nФункция `gcd` из модуля `math` принимает два целых числа и возвращает их наибольший общий делитель.\\\nДля решения следует использовать функцию `gcd` из модуля `math`, импортированную под псевдонимом `nod`.\n\n**Формат ввода**\\\nДве строки: `a` и `b` (целые положительные).\n\n**Формат вывода**\\\nТри строки: `Наборов: <число>`, `Шоколадок в наборе: <число>`, `Мармеладок в наборе: <число>`.',
      tests: [
        {
          input: '24\n36',
          output: 'Наборов: 12\nШоколадок в наборе: 2\nМармеладок в наборе: 3',
          example: true,
        },
        {
          input: '7\n5',
          output: 'Наборов: 1\nШоколадок в наборе: 7\nМармеладок в наборе: 5',
          example: false,
        },
        {
          input: '100\n100',
          output: 'Наборов: 100\nШоколадок в наборе: 1\nМармеладок в наборе: 1',
          example: false,
        },
        {
          input: '18\n6',
          output: 'Наборов: 6\nШоколадок в наборе: 3\nМармеладок в наборе: 1',
          example: false,
        },
      ],
    },
    {
      id: '9.1-21',
      kind: 'code',
      prompt:
        '**Площадь пиццы**\\\nПиццерия указывает в меню площадь пиццы в квадратных сантиметрах, чтобы покупатель мог сравнить размеры. Площадь круга через диаметр `d` равна `π × d² / 4`.\\\nНапишите программу, которая читает диаметр и выводит площадь.\n\n**Дополнительная информация**\\\nСчитайте строго по формуле `pi * d * d / 4` и выведите целую часть результата с помощью `int()`.\\\nДля решения следует использовать константу `pi` из модуля `math` и функцию `int()`.\n\n**Формат ввода**\\\nОдна строка: диаметр пиццы в сантиметрах (целое положительное).\n\n**Формат вывода**\\\nОдно целое число: площадь.',
      tests: [
        {
          input: '30',
          output: '706',
          example: true,
        },
        {
          input: '25',
          output: '490',
          example: false,
        },
        {
          input: '40',
          output: '1256',
          example: false,
        },
        {
          input: '1',
          output: '0',
          example: false,
        },
      ],
    },
    {
      id: '9.1-22',
      kind: 'code',
      prompt:
        '**Ближайший пункт выдачи**\\\nПокупатель выбирает, в какой пункт выдачи заказать посылку. На карте его дом и пункты выдачи заданы координатами. Нужно найти пункт, который ближе всего к дому. Если ближайших пунктов несколько, выберите тот, у которого номер меньше.\\\nНапишите программу, которая читает координаты дома и пунктов и выводит номер ближайшего пункта.\n\n**Дополнительная информация**\\\nДля решения следует использовать функцию `dist` из модуля `math` и кортежи.\n\n**Формат ввода**\\\nПервая строка: координаты дома `x` и `y` через пробел. Вторая строка: число пунктов `n`. Далее `n` строк: координаты пунктов через пробел. Пункты нумеруются с 1, все координаты целые.\n\n**Формат вывода**\\\nОдна строка: `Пункт <номер>`.',
      tests: [
        {
          input: '0 0\n3\n3 4\n1 1\n-2 0',
          output: 'Пункт 2',
          example: true,
        },
        {
          input: '5 5\n1\n5 5',
          output: 'Пункт 1',
          example: false,
        },
        {
          input: '0 0\n3\n0 2\n2 0\n1 3',
          output: 'Пункт 1',
          example: false,
        },
        {
          input: '10 -3\n4\n0 0\n9 9\n12 -1\n10 -6',
          output: 'Пункт 3',
          example: false,
        },
      ],
    },
    {
      id: '9.1-23',
      kind: 'code',
      prompt:
        '**Проверка логина**\\\nПри регистрации на сайте логин принимается, только если он одновременно:\n1. состоит только из строчных латинских букв и цифр;\n2. начинается с буквы;\n3. содержит от 3 до 16 символов.\n\nНапишите программу, которая проверяет логин.\n\n**Дополнительная информация**\\\nДля решения следует использовать константы `ascii_lowercase` и `digits` из модуля `string`, оператор `in` и функцию `len()`.\n\n**Формат ввода**\\\nОдна строка без пробелов: логин.\n\n**Формат вывода**\\\n`Логин подходит` или `Логин не подходит`.',
      tests: [
        {
          input: 'student2026',
          output: 'Логин подходит',
          example: true,
        },
        {
          input: '2026student',
          output: 'Логин не подходит',
          example: false,
        },
        {
          input: 'Student',
          output: 'Логин не подходит',
          example: false,
        },
        {
          input: 'ab',
          output: 'Логин не подходит',
          example: false,
        },
        {
          input: 'abc',
          output: 'Логин подходит',
          example: false,
        },
        {
          input: 'my_login',
          output: 'Логин не подходит',
          example: false,
        },
        {
          input: 'abcdefghijklmnopq',
          output: 'Логин не подходит',
          example: false,
        },
      ],
    },
  ],
};
