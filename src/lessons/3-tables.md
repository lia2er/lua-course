=== Таблиці

# arrays | Списки | Таблиця як масив, ipairs, insert і remove

Таблиця — єдина складена структура даних у Lua. З неї роблять списки, словники, об’єкти, модулі. Почнемо зі списку:

```lua
local planets = {"Меркурій", "Венера", "Земля", "Марс"}

print(planets[1])          -- перший елемент має номер 1
print(planets[#planets])   -- останній: # дає довжину
print(planets[99])         -- такого немає, буде nil

planets[2] = "Венера!"
print(planets[2])
```

## Перебір

```lua
local prices = {120, 45, 300}

for i, price in ipairs(prices) do
  print(i, price)
end
```

`ipairs` видає номер і значення, крок за кроком, доки не натрапить на `nil`. Коли номер не потрібен, на його місці пишуть `_`.

## Додати й вилучити

```lua
local queue = {"Аня", "Богдан"}

table.insert(queue, "Віра")       -- у кінець
table.insert(queue, 1, "Гліб")    -- на перше місце, решта зсувається
queue[#queue + 1] = "Дарина"      -- теж у кінець

print(table.remove(queue, 1))     -- вилучає перший і повертає його
print(table.remove(queue))        -- без номера вилучає останній
print(table.concat(queue, ", "))  -- склеює список у рядок
```

## Таблиця передається за посиланням

Присвоєння таблицю **не копіює**. Обидва імені вказують на ту саму:

```lua
local a = {1, 2, 3}
local b = a
b[1] = 100
print(a[1])
print({1} == {1})   -- дві різні таблиці, хоч і однакові на вигляд
```

Тому, якщо функція має повернути змінений список, зазвичай створюють новий, а оригінал не чіпають.

:::quiz
? Є `local t = {10, 20, 30}`. Що дасть `t[#t + 1]`?
- 30
- Помилку
+ nil
= Елемента з номером 4 не існує, а читання відсутнього елемента дає `nil`. Саме туди зручно записувати новий.
:::

:::task arr-average | Середній бал | 1
Функція `average(list)` повертає середнє арифметичне чисел списку. Для порожнього списку поверни 0.
@start
local function average(list)

end

print(average({10, 8, 12}))
print(average({}))
@hint
Збери суму циклом `ipairs`, потім поділи на `#list`.
@hint
Порожній список перевір першим: `if #list == 0 then return 0 end`.
@solution
local function average(list)
  if #list == 0 then return 0 end
  local sum = 0
  for _, x in ipairs(list) do
    sum = sum + x
  end
  return sum / #list
end

print(average({10, 8, 12}))
print(average({}))
@tests
> average({10, 8, 12}) => 10
> average({7}) => 7
> average({1, 2}) => 1.5
> average({}) => 0
:::

:::task arr-positive | Лише додатні | 1
Функція `positive(list)` повертає **новий** список тільки з додатними числами, у тому самому порядку. Нуль додатним не є.
@start
local function positive(list)
  local result = {}

  return result
end

print(table.concat(positive({3, -1, 0, 8, -5}), " "))
@hint
Усередині циклу: якщо `x > 0`, то `table.insert(result, x)`.
@solution
local function positive(list)
  local result = {}
  for _, x in ipairs(list) do
    if x > 0 then
      table.insert(result, x)
    end
  end
  return result
end

print(table.concat(positive({3, -1, 0, 8, -5}), " "))
@tests
> positive({3, -1, 0, 8, -5}) => {3, 8}
> positive({-1, -2}) => {}
> positive({}) => {}
__test("Початковий список не змінився", function()
  local t = {1, -1, 2}
  positive(t)
  __eq(t, {1, -1, 2})
end)
:::

:::task arr-reverse | Навпаки | 2
Функція `reversed(list)` повертає новий список з елементами у зворотному порядку.
@start
local function reversed(list)

end

print(table.concat(reversed({"а", "б", "в"}), " "))
@hint
Пройди номери від `#list` до 1 з кроком `-1`.
@solution
local function reversed(list)
  local result = {}
  for i = #list, 1, -1 do
    result[#result + 1] = list[i]
  end
  return result
end

print(table.concat(reversed({"а", "б", "в"}), " "))
@tests
> reversed({"а", "б", "в"}) => {"в", "б", "а"}
> reversed({1, 2, 3, 4}) => {4, 3, 2, 1}
> reversed({}) => {}
__test("Початковий список не змінився", function()
  local t = {1, 2, 3}
  reversed(t)
  __eq(t, {1, 2, 3})
end)
:::

# dicts | Словники | Ключі, pairs та вкладені таблиці

Замість номерів ключем може бути текст. Виходить картка з полями:

```lua
local cat = {name = "Мурчик", age = 3, indoor = true}

print(cat.name)
print(cat["age"])     -- те саме, що cat.age

cat.age = 4           -- змінити
cat.color = "рудий"   -- додати
cat.indoor = nil      -- видалити

for key, value in pairs(cat) do
  print(key, value)
end
```

`pairs` обходить усі ключі, але **порядок не гарантовано**. Запусти приклад кілька разів і порівняй.

## Крапка чи дужки

`t.name` — це завжди ключ `"name"`. Якщо назва ключа лежить у змінній, потрібні квадратні дужки:

```lua
local stock = {apple = 5, pear = 0, ["dragon fruit"] = 2}
local wanted = "apple"

print(stock[wanted])    -- 5
print(stock.wanted)     -- nil: ключа "wanted" немає
print(stock["dragon fruit"])
```

## Підрахунок

Дуже поширений прийом: якщо ключа ще немає, починаємо з нуля.

```lua
local votes = {"так", "ні", "так", "так"}
local count = {}

for _, v in ipairs(votes) do
  count[v] = (count[v] or 0) + 1
end

print("так: " .. count["так"], "ні: " .. count["ні"])
```

## Таблиці в таблицях

```lua
local team = {
  {name = "Іра", role = "дизайн", skills = {"Figma", "CSS"}},
  {name = "Остап", role = "код", skills = {"Lua", "C"}},
}

print(team[2].name, team[2].skills[1])

for _, person in ipairs(team) do
  print(person.name .. ": " .. table.concat(person.skills, ", "))
end
```

> Оператор `#` рахує тільки елементи з номерами 1, 2, 3… Для словника він дасть 0, тож ключі рахують циклом `pairs`.

:::quiz
? Як видалити поле `color` з таблиці `car`?
- `delete car.color`
+ `car.color = nil`
- `table.remove(car, "color")`
= Присвоєння `nil` прибирає ключ. `table.remove` працює лише з номерами у списках.
:::

:::task dict-count | Частота слів | 1
Функція `countWords(words)` отримує список слів і повертає словник «слово → скільки разів трапилось».
@start
local function countWords(words)

end

local c = countWords({"кіт", "пес", "кіт"})
for word, n in pairs(c or {}) do print(word, n) end
@hint
Подивись на приклад з голосуванням: `count[v] = (count[v] or 0) + 1`.
@solution
local function countWords(words)
  local count = {}
  for _, word in ipairs(words) do
    count[word] = (count[word] or 0) + 1
  end
  return count
end

local c = countWords({"кіт", "пес", "кіт"})
for word, n in pairs(c or {}) do print(word, n) end
@tests
> countWords({"кіт", "пес", "кіт"}) => {["кіт"] = 2, ["пес"] = 1}
> countWords({"а", "а", "а"}) => {["а"] = 3}
> countWords({}) => {}
:::

:::task dict-cart | Кошик | 1
Кошик — це список товарів, у кожного є `price` та `qty`. Функція `total(cart)` повертає загальну вартість. Якщо `qty` не вказано, вважай, що товар один.
@start
local cart = {
  {name = "Чай", price = 80, qty = 2},
  {name = "Чашка", price = 150},
}

local function total(cart)

end

print(total(cart))
@hint
Вартість однієї позиції: `item.price * (item.qty or 1)`.
@solution
local cart = {
  {name = "Чай", price = 80, qty = 2},
  {name = "Чашка", price = 150},
}

local function total(cart)
  local sum = 0
  for _, item in ipairs(cart) do
    sum = sum + item.price * (item.qty or 1)
  end
  return sum
end

print(total(cart))
@tests
> total(cart) => 310
> total({}) => 0
> total({{price = 5, qty = 10}}) => 50
> total({{price = 7}, {price = 3}}) => 10
:::

:::task dict-group | За першою літерою | 2
Функція `groupByFirst(words)` розкладає слова (латиницею) за першою літерою. Результат — словник, де під кожною літерою лежить список слів.

Для `{"ant", "bee", "ape"}` вийде `{a = {"ant", "ape"}, b = {"bee"}}`.
@start
local function groupByFirst(words)

end

local g = groupByFirst({"ant", "bee", "ape"})
if g then print(table.concat(g.a, ", ")) end
@hint
Ключ: `local key = word:sub(1, 1)`.
@hint
Перш ніж додавати слово, переконайся, що список під ключем існує: `groups[key] = groups[key] or {}`.
@solution
local function groupByFirst(words)
  local groups = {}
  for _, word in ipairs(words) do
    local key = word:sub(1, 1)
    groups[key] = groups[key] or {}
    table.insert(groups[key], word)
  end
  return groups
end

local g = groupByFirst({"ant", "bee", "ape"})
if g then print(table.concat(g.a, ", ")) end
@tests
> groupByFirst({"ant", "bee", "ape"}) => {a = {"ant", "ape"}, b = {"bee"}}
> groupByFirst({"lua"}) => {l = {"lua"}}
> groupByFirst({}) => {}
:::

# sorting | Сортування та бібліотека table | sort, concat, unpack

`table.sort` впорядковує список **на місці**, тобто змінює саму таблицю:

```lua
local nums = {42, 7, 19}
table.sort(nums)
print(table.concat(nums, " "))

local fruits = {"pear", "apple", "fig"}
table.sort(fruits)
print(table.concat(fruits, " "))
```

## Власний порядок

Другим аргументом можна передати функцію. Вона отримує два елементи й відповідає: чи має перший стояти раніше?

```lua
local nums = {42, 7, 19}
table.sort(nums, function(a, b) return a > b end)
print(table.concat(nums, " "))

local cities = {
  {name = "Lviv", people = 717},
  {name = "Kyiv", people = 2952},
  {name = "Odesa", people = 1010},
}
table.sort(cities, function(a, b) return a.people > b.people end)
for i, c in ipairs(cities) do
  print(i .. ". " .. c.name)
end
```

Функція без імені просто на місці аргументу — звична річ у Lua.

> Порівнюй строго: `<` або `>`. З `<=` сортування може впасти з помилкою `invalid order function for sorting`.

## Кілька критеріїв

```lua
local players = {
  {name = "Zoe", score = 50},
  {name = "Max", score = 80},
  {name = "Ada", score = 50},
}

table.sort(players, function(a, b)
  if a.score ~= b.score then
    return a.score > b.score    -- спершу за рахунком
  end
  return a.name < b.name        -- за однакового рахунку — за ім’ям
end)

for _, p in ipairs(players) do print(p.score, p.name) end
```

## Копія та розпакування

```lua
local original = {3, 1, 2}
local copy = {table.unpack(original)}   -- 3, 1, 2 у нову таблицю
table.sort(copy)
print(table.concat(original, " "), table.concat(copy, " "))

print(math.max(table.unpack(original)))
```

:::quiz
? Що поверне `table.sort(t)`?
- Новий відсортований список
- Той самий список `t`
+ Нічого
= Сортування змінює `t` і не повертає значень. Тому `local s = table.sort(t)` запише в `s` значення `nil`.
:::

:::task sort-top | Три найкращі | 2
Функція `top3(scores)` повертає новий список із трьох найбільших чисел, від більшого до меншого. Якщо чисел менше ніж три, поверни всі. Початковий список змінювати не можна.
@start
local function top3(scores)

end

print(table.concat(top3({15, 90, 40, 77}) or {}, " "))
@hint
Спершу копія: `local copy = {table.unpack(scores)}`. Її вже можна сортувати.
@hint
Перші три елементи `copy` перенеси в результат. Для `for i = 1, 3` зайві `copy[i]` будуть `nil`, і це не зашкодить.
@solution
local function top3(scores)
  local copy = {table.unpack(scores)}
  table.sort(copy, function(a, b) return a > b end)
  return {copy[1], copy[2], copy[3]}
end

print(table.concat(top3({15, 90, 40, 77}) or {}, " "))
@tests
> top3({15, 90, 40, 77}) => {90, 77, 40}
> top3({5, 5, 5, 1}) => {5, 5, 5}
> top3({2, 8}) => {8, 2}
> top3({}) => {}
__test("Початковий список не змінився", function()
  local t = {1, 3, 2}
  top3(t)
  __eq(t, {1, 3, 2})
end)
:::

:::task sort-board | Таблиця лідерів | 2
Функція `leaderboard(players)` отримує список гравців з полями `name` та `score`. Поверни список рядків, упорядкований за рахунком від більшого. За однакового рахунку — за ім’ям в алфавітному порядку.

```text
1. Max — 80
2. Ada — 50
3. Zoe — 50
```
@start
local players = {
  {name = "Zoe", score = 50},
  {name = "Max", score = 80},
  {name = "Ada", score = 50},
}

local function leaderboard(players)

end

for _, line in ipairs(leaderboard(players) or {}) do print(line) end
@hint
Порівняння з двома критеріями вже є в прикладі вище.
@hint
Після сортування збери рядки: `string.format("%d. %s — %d", i, p.name, p.score)`.
@solution
local players = {
  {name = "Zoe", score = 50},
  {name = "Max", score = 80},
  {name = "Ada", score = 50},
}

local function leaderboard(players)
  local sorted = {table.unpack(players)}
  table.sort(sorted, function(a, b)
    if a.score ~= b.score then
      return a.score > b.score
    end
    return a.name < b.name
  end)

  local lines = {}
  for i, p in ipairs(sorted) do
    lines[i] = string.format("%d. %s — %d", i, p.name, p.score)
  end
  return lines
end

for _, line in ipairs(leaderboard(players) or {}) do print(line) end
@tests
> leaderboard(players) => {"1. Max — 80", "2. Ada — 50", "3. Zoe — 50"}
> leaderboard({{name = "B", score = 1}, {name = "A", score = 1}}) => {"1. A — 1", "2. B — 1"}
> leaderboard({}) => {}
:::

:::task sort-unique | Без повторів | 2
Функція `unique(list)` повертає новий список без повторів. Порядок — за першою появою.

Для `{3, 1, 3, 2, 1}` вийде `{3, 1, 2}`.
@start
local function unique(list)

end

print(table.concat(unique({3, 1, 3, 2, 1}) or {}, " "))
@hint
Заведи допоміжний словник `seen` і познач у ньому все, що вже траплялося: `seen[x] = true`.
@solution
local function unique(list)
  local seen, result = {}, {}
  for _, x in ipairs(list) do
    if not seen[x] then
      seen[x] = true
      result[#result + 1] = x
    end
  end
  return result
end

print(table.concat(unique({3, 1, 3, 2, 1}) or {}, " "))
@tests
> unique({3, 1, 3, 2, 1}) => {3, 1, 2}
> unique({"a", "a", "a"}) => {"a"}
> unique({1, 2, 3}) => {1, 2, 3}
> unique({}) => {}
:::
