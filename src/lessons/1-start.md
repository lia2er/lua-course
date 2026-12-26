=== Перші кроки

# hello | Перша програма | print, коментарі та повідомлення про помилки

Lua (португальською «місяць») з’явилася 1993 року в Бразилії. Це невелика мова, яку зручно вбудовувати в інші програми: нею пишуть ігри в Roblox та LÖVE, аддони для World of Warcraft, конфіги Neovim.

Програма — це список команд, що виконуються згори вниз. Команда `print` показує значення в консолі:

```lua
print("Доброго вечора!")
print(12 + 30)
print("кава", 45, "грн")
```

Натисни **Запустити** або `Ctrl+Enter`. Потім зміни щось у коді й запусти знову: зламати тут нічого не вийде, а кнопка «Скинути» поверне початковий варіант.

Текст завжди беремо в лапки, числа пишемо без них. Кілька значень розділяємо комами.

## Коментарі

Усе, що стоїть після `--`, Lua ігнорує. Так лишають пояснення або тимчасово вимикають рядок.

```lua
-- Цей рядок нічого не робить
print("А цей працює")  -- коментар може стояти й тут
-- print("Вимкнено")

--[[
  Коментар
  на кілька рядків
]]
```

## Коли щось пішло не так

Помилки бачать усі, і щодня. Головне — навчитися їх читати. Запусти:

```lua err
print("Рядок 1 виконався")
print("Рядок 2 теж")
pront("А тут одрук")
```

Повідомлення каже, **де** проблема (рядок 3) і **що** сталося: `attempt to call a nil value` — спроба викликати те, чого немає. Під ним курс додає пояснення українською.

:::quiz
? Що з’явиться в консолі після `print("2 + 2")`?
- 4
+ 2 + 2
- Помилка
= У лапках текст, і Lua виводить його як є. Щоб порахувати, прибери лапки: `print(2 + 2)`.
:::

:::task hello-card | Візитка мови | 1
Виведи три рядки, точно як у зразку:

```text
Lua
рік: 1993
країна: Бразилія
```
@start
-- Три рядки, отже, три команди print

@hint
Кожен `print` починає новий рядок. Перший: `print("Lua")`.
@solution
print("Lua")
print("рік: 1993")
print("країна: Бразилія")
@tests
>out "Lua\nрік: 1993\nкраїна: Бразилія"
:::

:::task hello-fix | Три помилки | 1
Програма мала порахувати до старту, але в ній три помилки. Запускай, читай повідомлення, виправляй по одній.

```text
три
два
один
старт!
```
@start
print("три")
print("два)
Print("один")
print(старт!)
@hint
Перша: у другому рядку не закрито лапки.
@hint
Друга: Lua розрізняє великі й малі літери, `Print` і `print` — різні імена.
@hint
Третя: текст без лапок Lua вважає кодом.
@solution
print("три")
print("два")
print("один")
print("старт!")
@tests
>out "три\nдва\nодин\nстарт!"
:::

# vars | Змінні й типи | local, nil та перетворення типів

Змінна зберігає значення під іменем. Нову створюємо через `local`, далі звертаємося просто за іменем:

```lua
local coins = 10
print(coins)

coins = coins + 5   -- взяти старе значення, додати 5, записати назад
print(coins)
```

В іменах дозволені латинські літери, цифри та `_`. Кирилиця й пробіли — ні. Ім’я не може починатися з цифри.

## Навіщо local

Без `local` змінна буде глобальною: її бачить і може змінити будь-яка частина програми. У великому коді це джерело прикрих помилок, тож звикни писати `local` одразу.

## Типи значень

```lua
print(type("Київ"))    -- string: текст
print(type(36.6))      -- number: число
print(type(true))      -- boolean: true або false
print(type(nil))       -- nil: «нічого»
print(type({}))        -- table: таблиця, про неї згодом
print(type(print))     -- function: функція
```

`nil` — окремий тип з єдиним значенням. Його має все, чому ще нічого не присвоїли. Lua не скаржиться на невідоме ім’я, а мовчки дає `nil`:

```lua
local score = 100
print(scroe)   -- одрук в імені
```

Якщо бачиш у консолі несподіваний `nil`, перш за все перевір назви.

## Текст і числа разом

Оператор `..` склеює рядки. Числа він перетворить на текст сам, а для решти типів є `tostring`. У зворотний бік працює `tonumber`:

```lua
local city, degrees = "Одеса", 27
print(city .. ": +" .. degrees .. "°")
print("Море тепле? " .. tostring(true))

print(tonumber("15") + 1)
print(tonumber("п’ятнадцять"))   -- не число, тому nil
```

> В арифметиці Lua спробує перетворити текст сама: `"10" + 5` дасть 15. Але `"10 грн" + 5` уже впаде з помилкою, тож надійніше писати `tonumber` явно й перевіряти результат.

:::quiz
? Що виведе цей код: `local a = 5; local b = a; a = 9; print(b)`?
- 9
+ 5
- nil
= У `b` потрапило значення, яке `a` мала на той момент. Подальші зміни `a` на `b` не впливають.
:::

:::task vars-profile | Профіль гравця | 1
Створи три змінні: `nick` (рядок), `level` (число) та `online` (логічне значення). Значення вигадай сам або сама.

Потім виведи рядок за зразком, використавши змінні `nick` і `level`:

```text
Sova — рівень 7
```
@start
local nick = "..."

@hint
Логічне значення пишуть без лапок: `local online = true`.
@hint
Склеюй так: `nick .. " — рівень " .. level`. Тире можна скопіювати з умови.
@solution
local nick = "Sova"
local level = 7
local online = true

print(nick .. " — рівень " .. level)
@tests
__test("nick — рядок", function() __eq(type(nick), "string") end)
__test("level — число", function() __eq(type(level), "number") end)
__test("online — true або false", function() __eq(type(online), "boolean") end)
__test("Рядок складено за зразком", function() __eq(__out(), tostring(nick) .. " — рівень " .. tostring(level)) end)
:::

:::task vars-swap | Переплутані коробки | 1
Наліпки на коробках переплутали. Поміняй значення `left` і `right` місцями так, щоб код працював для будь-яких значень: слова «чай» і «кава» вдруге не пиши.
@start
local left = "чай"
local right = "кава"

-- тут поміняй їх місцями

print(left, right)
@hint
Якщо написати `left = right`, старе значення `left` зникне. Спершу збережи його в третій змінній.
@hint
Коротший шлях: Lua вміє присвоювати кілька значень одразу, `a, b = 1, 2`.
@solution
local left = "чай"
local right = "кава"

left, right = right, left

print(left, right)
@tests
> left => "кава"
> right => "чай"
__test("Слова не написані вдруге", function()
  local _, n = __src:gsub('"кава"', "")
  __ok(n == 1, "Слово «кава» має бути в коді лише раз")
end)
:::

:::task vars-sum | Сума з форми | 1
З вебформи прийшли два тексти. Спробуй запустити: `..` склеює їх у `"1250350"`. А потрібна сума, число 1600. Виправ обчислення `total`.
@start
local salary = "1250"
local bonus = "350"

local total = salary .. bonus

print(total)
@hint
Кожен текст треба перетворити на число: `tonumber(salary)`.
@solution
local salary = "1250"
local bonus = "350"

local total = tonumber(salary) + tonumber(bonus)

print(total)
@tests
> total => 1600
__test("total — саме число", function() __eq(type(total), "number") end)
:::

# numbers | Числа | Арифметика, остача, округлення й бібліотека math

```lua
print(9 + 4, 9 - 4, 9 * 4)
print(9 / 4)     -- 2.25  ділення
print(9 // 4)    -- 2     скільки разів вміщується повністю
print(9 % 4)     -- 1     остача
print(2 ^ 8)     -- 256.0 степінь
print((2 + 3) * 4)
```

Пара `//` та `%` розкладає число на частини. Наприклад, 135 хвилин — це `135 // 60` годин і `135 % 60` хвилин.

## Цілі й дробові

Lua розрізняє цілі (`integer`) та дробові (`float`) числа. Оператори `/` і `^` завжди дають дробове, навіть коли ділиться націло:

```lua
print(8 / 2)            -- 4.0
print(8 // 2)           -- 4
print(4 == 4.0)         -- true, за значенням вони рівні
print(math.type(4))
print(math.type(4.0))
```

Дробові зберігаються наближено, тому не порівнюй їх на точну рівність:

```lua
print(0.1 + 0.2 == 0.3)
print(string.format("%.17f", 0.1 + 0.2))
```

## Бібліотека math

```lua
print(math.floor(7.9))       -- 7, округлення вниз
print(math.ceil(7.1))        -- 8, округлення вгору
print(math.min(3, 1, 2), math.max(3, 1, 2))
print(math.abs(-12))
print(math.sqrt(81))
print(math.pi)
print(math.random(1, 6))     -- кубик: щоразу інше число
```

> Округлення до найближчого цілого в бібліотеці немає. Його роблять так: `math.floor(x + 0.5)`.

:::quiz
? Скільки буде `20 // 6` та `20 % 6`?
+ 3 і 2
- 3.33 і 2
- 4 і 4
= Шістка вміщується у двадцять тричі, це 18, і лишається 2.
:::

:::task num-pizza | Піца на компанію | 1
Замовили `pizzas` піц по 8 шматків. Поділіть їх порівну між `friends` друзями. Обчисли:

- `each` — скільки цілих шматків дістанеться кожному;
- `left` — скільки шматків залишиться.
@start
local pizzas = 3
local friends = 5

local each = 0
local left = 0

print(each, left)
@hint
Спершу порахуй усі шматки: `local slices = pizzas * 8`.
@hint
Далі знадобляться `//` та `%`.
@solution
local pizzas = 3
local friends = 5

local slices = pizzas * 8
local each = slices // friends
local left = slices % friends

print(each, left)
@tests
> each => 4
> left => 4
__test("Обчислено через змінні", function()
  local _, p = __src:gsub("pizzas", "")
  local _, f = __src:gsub("friends", "")
  __ok(p >= 2 and f >= 3, "Використай у формулах pizzas і friends")
end)
:::

:::task num-temp | За Фаренгейтом | 1
Переведи `celsius` у градуси Фаренгейта: помнож на 9, поділи на 5, додай 32. Результат округли до найближчого цілого й запиши в `fahrenheit`.
@start
local celsius = 36.6

local fahrenheit = 0

print(fahrenheit)
@hint
Точне значення — 97.88, отже, після округлення має бути 98.
@hint
Округлення: `math.floor(x + 0.5)`.
@solution
local celsius = 36.6

local fahrenheit = math.floor(celsius * 9 / 5 + 32 + 0.5)

print(fahrenheit)
@tests
> fahrenheit => 98
__test("Число ціле, без «.0»", function() __eq(math.type(fahrenheit), "integer") end)
:::

:::task num-digits | Перевертень | 2
Маємо трицифрове число `n`. Запиши в `reversed` число з тими самими цифрами у зворотному порядку: з 472 має вийти 274. Тільки арифметика, без рядків.
@start
local n = 472

local reversed = 0

print(reversed)
@hint
Остання цифра — `n % 10`, перша — `n // 100`.
@hint
Середня: відкинь останню через `n // 10`, а потім візьми остачу від 10.
@hint
Збери число: перша нова цифра множиться на 100, друга на 10.
@solution
local n = 472

local a = n // 100
local b = n // 10 % 10
local c = n % 10
local reversed = c * 100 + b * 10 + a

print(reversed)
@tests
> reversed => 274
__test("Обчислено з n, а не вписано вручну", function()
  __ok(not __src:find("274"), "Відповідь має рахуватися з n")
end)
:::

# strings | Рядки | Методи рядків, format і кирилиця

Лапки можуть бути подвійними або одинарними. Довгий текст зручно писати в `[[ ]]`:

```lua
print('Він сказав: "Привіт"')
print("Перший\nДругий")     -- \n починає новий рядок
print([[
Усе між дужками
лишається як є: \n]])
```

## Методи

Функції рядка викликаємо через двокрапку. Сам рядок не змінюється ніколи, метод повертає новий.

```lua
local s = "moonlight"
print(#s)               -- довжина
print(s:upper())
print(s:sub(1, 4))      -- з 1-го по 4-й символ
print(s:sub(5))         -- з 5-го до кінця
print(s:sub(-5))        -- останні п’ять
print(s:rep(3, " "))    -- тричі, через пробіл
print(s:reverse())
print(s:find("light"))  -- де починається і закінчується
```

Позиції рахуються **з одиниці**. Від’ємні рахують з кінця.

## string.format

Коли частин багато, замість `..` краще взяти шаблон:

```lua
print(string.format("%s: %d шт. по %.2f грн", "Яблука", 6, 12.5))
print(string.format("Рейс %04d", 42))
print(string.format("[%-8s][%8s]", "ліво", "право"))
print(string.format("[%-8s][%8s]", "left", "right"))
```

`%s` — будь-який текст, `%d` — ціле, `%.2f` — два знаки після крапки. Число перед літерою задає ширину, мінус притискає до лівого краю.

## Чому кирилиця з’їхала

У попередньому прикладі українські слова вирівнялися гірше. Lua рахує **байти**, а кожна наша літера займає два. Кількість справжніх символів дає `utf8.len`:

```lua
local word = "ґанок"
print(#word, utf8.len(word))
print(word:upper())          -- кирилиці upper не знає

for _, code in utf8.codes(word) do   -- перебір символів
  print(utf8.char(code))
end
```

У завданнях на `sub`, `upper` та довжину нижче буде лише латиниця.

:::quiz
? Що поверне `("telescope"):sub(3, 5)`?
- elesc
+ les
- esc
= Третій символ — `l`, п’ятий — `s`. Обидві межі входять у результат.
:::

:::task str-login | Логін для пошти | 1
Склади `login` з першої літери імені та повного прізвища, усе малими літерами. Для Taras Shevchenko вийде `tshevchenko`.
@start
local first = "Taras"
local last = "Shevchenko"

local login = ""

print(login)
@hint
Перша літера: `first:sub(1, 1)`.
@hint
Можна склеїти в дужках і одразу перетворити: `(a .. b):lower()`.
@solution
local first = "Taras"
local last = "Shevchenko"

local login = (first:sub(1, 1) .. last):lower()

print(login)
@tests
> login => "tshevchenko"
__test("Працює через змінні", function()
  __ok(not __src:find('"tshevchenko"'), "Збери логін із first та last")
end)
:::

:::task str-frame | Вивіска | 1
Виведи `title` у рамці. Лінія зі знаків `=` має бути такою завдовжки, як сам текст, для будь-якого тексту.

```text
=========
OPEN 24/7
=========
```
@start
local title = "OPEN 24/7"

@hint
Лінія: `("="):rep(...)`, а довжину тексту дає `#title`.
@solution
local title = "OPEN 24/7"

local line = ("="):rep(#title)
print(line)
print(title)
print(line)
@tests
>out "=========\nOPEN 24/7\n========="
__test("Довжину лінії обчислено", function()
  __ok(__src:find("#%s*title") or __src:find("len"), "Візьми довжину через #title")
end)
:::

:::task str-receipt | Рядок чека | 2
Сформуй `line` за допомогою `string.format`: назва займає 10 позицій і притиснута ліворуч, ціна займає 8 позицій, притиснута праворуч і має два знаки після крапки.

```text
Coffee       45.50
```
@start
local name = "Coffee"
local price = 45.5

local line = ""

print(line)
print(#line)   -- має бути 18
@hint
Назва: `%-10s`.
@hint
Ціна поєднує ширину й точність: `%8.2f`.
@solution
local name = "Coffee"
local price = 45.5

local line = string.format("%-10s%8.2f", name, price)

print(line)
print(#line)
@tests
> line => "Coffee       45.50"
> #line => 18
:::
